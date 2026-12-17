import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { getDexieDb } from "@/lib/storage/dexie-db";
import { getLocalDashboardSummary } from "@/lib/services/local-dashboard-summary";
import { createTransaction } from "@/lib/repositories/transaction-repository";
import { createRecurrenceRule, listPendingRecurrenceInstances, reconcileRecurrence } from "./recurrence-service";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";

beforeAll(() => {
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  };
  g.window = globalThis;
});

async function seedRules(scope: string) {
  await createRecurrenceRule(
    { dayOfMonth: 5, recurrenceType: "unlimited", unlimitedMode: "automatic", template: { name: "Auto", type: "expense", categoryId: "A", categoryName: "A", amount: 10, startDate: "2026-01-10" } },
    scope,
  );
  await createRecurrenceRule(
    { dayOfMonth: 8, recurrenceType: "unlimited", unlimitedMode: "manual", template: { name: "Manual", type: "expense", categoryId: "A", categoryName: "A", amount: 20, startDate: "2026-01-10" } },
    scope,
  );
  await createRecurrenceRule(
    { dayOfMonth: 12, recurrenceType: "limited", maxCycles: 3, template: { name: "Limited", type: "expense", categoryId: "A", categoryName: "A", amount: 30, startDate: "2026-01-10" } },
    scope,
  );
}

describe("reconcileRecurrence concurrency and write minimization", () => {
  it("concurrent calls for the same scope do not duplicate transactions or instances", async () => {
    const scope = "reconcile-concurrent";
    await seedRules(scope);
    const ref = new Date(2026, 5, 15);

    await Promise.all([reconcileRecurrence(scope, ref), reconcileRecurrence(scope, ref), reconcileRecurrence(scope, ref)]);

    const db = getDexieDb();
    const txs = (await db.transactions.toArray()).filter((t) => t.ownerScope === scope);
    const keys = txs.map((t) => `${t.recurrenceRuleId}|${t.transactionDate}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(txs.filter((t) => t.name === "Limited")).toHaveLength(3);

    const instances = (await db.recurrenceInstances.toArray()).filter((i) => i.ownerScope === scope);
    const instKeys = instances.map((i) => `${i.recurrenceRuleId}|${i.monthRef}`);
    expect(new Set(instKeys).size).toBe(instKeys.length);
    expect(instances.length).toBeGreaterThan(0);
  });

  it("a call made while another is running still observes later rule changes (no stale sharing)", async () => {
    const scope = "reconcile-fresh";
    const ref = new Date(2026, 5, 15);
    const first = reconcileRecurrence(scope, ref);
    await createRecurrenceRule(
      { dayOfMonth: 5, recurrenceType: "limited", maxCycles: 2, template: { name: "Late", type: "expense", categoryId: "A", categoryName: "A", amount: 1, startDate: "2026-01-10" } },
      scope,
    );
    await Promise.all([first, reconcileRecurrence(scope, ref)]);
    const txs = (await getDexieDb().transactions.toArray()).filter((t) => t.ownerScope === scope && t.name === "Late");
    expect(txs).toHaveLength(2);
  });

  it("reconcile with no changes performs no rule writes and keeps updatedAt", async () => {
    const scope = "reconcile-noop";
    await seedRules(scope);
    const ref = new Date(2026, 5, 15);
    await reconcileRecurrence(scope, ref);

    const db = getDexieDb();
    const before = (await db.recurrenceRules.toArray()).filter((r) => r.ownerScope === scope);
    const putSpy = vi.spyOn(db.recurrenceRules, "put");
    const txPutSpy = vi.spyOn(db.transactions, "put");
    const instPutSpy = vi.spyOn(db.recurrenceInstances, "put");

    await reconcileRecurrence(scope, ref);

    expect(putSpy).not.toHaveBeenCalled();
    expect(txPutSpy).not.toHaveBeenCalled();
    expect(instPutSpy).not.toHaveBeenCalled();
    const after = (await db.recurrenceRules.toArray()).filter((r) => r.ownerScope === scope);
    expect(after.map((r) => [r.id, r.updatedAt]).sort()).toEqual(before.map((r) => [r.id, r.updatedAt]).sort());
    vi.restoreAllMocks();
  });

  it("limited rule is deactivated once all cycles are generated", async () => {
    const scope = "reconcile-limited-done";
    await seedRules(scope);
    await reconcileRecurrence(scope, new Date(2026, 5, 15));
    const rules = (await getDexieDb().recurrenceRules.toArray()).filter((r) => r.ownerScope === scope);
    const limited = rules.find((r) => r.recurrenceType === "limited")!;
    expect(limited.isActive).toBe(false);
    expect(limited.generatedCycles).toBe(3);
    expect(rules.filter((r) => r.isActive)).toHaveLength(2);
  });
});

describe("dashboard summary reads the transaction list once", () => {
  it("getLocalDashboardSummary calls listTransactions' range query a single time", async () => {
    const scope = "dashboard-single-read";
    setActiveOwnerScope(scope);
    await seedRules(scope);
    await createTransaction({
      id: "m1", ownerScope: scope, name: "x", type: "expense", categoryId: "A", categoryName: "A", amount: 1,
      transactionDate: "2026-03-10", recurrenceRuleId: null, source: "manual", status: "active", createdAt: "", updatedAt: "",
    });
    await getLocalDashboardSummary(12); // warm: generates recurrences

    const db = getDexieDb();
    const where = vi.spyOn(db.transactions, "where");
    await getLocalDashboardSummary(12);
    const scans = where.mock.calls.filter(([index]) => String(index) === "[ownerScope+status+transactionDate]");
    expect(scans).toHaveLength(1);
    vi.restoreAllMocks();
    expect(await listPendingRecurrenceInstances(scope)).toBeDefined();
  });
});
