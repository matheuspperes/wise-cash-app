import "fake-indexeddb/auto";
import { beforeAll, afterEach, describe, expect, it, vi } from "vitest";

import { getDexieDb } from "@/lib/storage/dexie-db";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";
import * as recurrenceService from "@/lib/services/recurrence-service";
import { bulkCreateFromCsv, listLocalTransactions } from "./local-transactions-gateway";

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

afterEach(() => {
  vi.restoreAllMocks();
});

const base = { type: "expense" as const, categoryId: "Mercado", recurrence: { enabled: false } };

describe("bulkCreateFromCsv", () => {
  it("imports 1000 rows atomically", async () => {
    setActiveOwnerScope("gw-test-1000");
    const rows = Array.from({ length: 1000 }, (_, i) => ({
      lineNumber: i + 2,
      input: { ...base, name: `Item ${i}`, amount: 10 + i, transactionDate: "2026-01-05" },
    }));

    const result = await bulkCreateFromCsv(rows);
    expect(result.created).toBe(1000);
    expect(result.skipped).toBe(0);

    const list = await listLocalTransactions({});
    expect(list.items).toHaveLength(1000);
  });

  it("creates recurrence rules and reconciles once", async () => {
    setActiveOwnerScope("gw-test-recurrence");
    const spy = vi.spyOn(recurrenceService, "reconcileRecurrence");

    const result = await bulkCreateFromCsv([
      {
        lineNumber: 2,
        input: {
          ...base,
          name: "Aluguel",
          amount: 1000,
          transactionDate: "2026-01-05",
          recurrence: { enabled: true, dayOfMonth: 5, recurrenceType: "limited", maxCycles: 3 },
        },
      },
      {
        lineNumber: 3,
        input: {
          ...base,
          name: "Internet",
          amount: 100,
          transactionDate: "2026-01-06",
          recurrence: { enabled: true, dayOfMonth: 6, recurrenceType: "limited", maxCycles: 2 },
        },
      },
    ]);

    expect(result.created).toBe(2);
    expect(spy).toHaveBeenCalledTimes(1);

    const db = getDexieDb();
    const rules = await db.recurrenceRules.where("ownerScope").equals("gw-test-recurrence").toArray().catch(
      () => db.recurrenceRules.toArray(),
    );
    expect(rules.filter((r) => r.ownerScope === "gw-test-recurrence")).toHaveLength(2);

    const all = (await db.transactions.toArray()).filter((t) => t.ownerScope === "gw-test-recurrence");
    // 2 originals + 3 + 2 generated cycles
    expect(all).toHaveLength(7);
  });

  it("skips invalid rows with reasons and imports the rest", async () => {
    setActiveOwnerScope("gw-test-skip");
    const result = await bulkCreateFromCsv([
      { lineNumber: 2, input: { ...base, name: "Ok", amount: 5, transactionDate: "2026-01-05" } },
      { lineNumber: 3, input: { ...base, name: "Ruim", amount: -1, transactionDate: "2026-01-05" } },
    ]);
    expect(result.created).toBe(1);
    expect(result.skippedReasons).toHaveLength(1);
    expect(result.skippedReasons[0].lineNumber).toBe(3);
  });

  it("persists nothing when a write fails mid-batch", async () => {
    setActiveOwnerScope("gw-test-atomic");
    const db = getDexieDb();
    vi.spyOn(db.transactions, "bulkAdd").mockRejectedValue(new Error("boom"));

    await expect(
      bulkCreateFromCsv([
        {
          lineNumber: 2,
          input: {
            ...base,
            name: "Rec",
            amount: 10,
            transactionDate: "2026-01-05",
            recurrence: { enabled: true, dayOfMonth: 5, recurrenceType: "limited", maxCycles: 2 },
          },
        },
        { lineNumber: 3, input: { ...base, name: "Outra", amount: 20, transactionDate: "2026-01-05" } },
      ]),
    ).rejects.toThrow();

    vi.restoreAllMocks();
    const txs = (await db.transactions.toArray()).filter((t) => t.ownerScope === "gw-test-atomic");
    const rules = (await db.recurrenceRules.toArray()).filter((r) => r.ownerScope === "gw-test-atomic");
    expect(txs).toHaveLength(0);
    expect(rules).toHaveLength(0);
  });
});
