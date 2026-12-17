import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { getDexieDb } from "@/lib/storage/dexie-db";
import type { RecurrencePendingItem } from "./recurrence-service";
import {
  comparePendingRecurrenceItems,
  createRecurrenceRule,
  filterPendingRecurrenceItemsForCurrentMonth,
  isSameLocalMonthYear,
  listRecurrenceRules,
  reconcileRecurrence,
} from "./recurrence-service";

beforeAll(() => {
  // The service guards on `window` + indexedDB; emulate a browser in node.
  (globalThis as { window?: unknown }).window = globalThis;
});

describe("pending item helpers", () => {
  it("isSameLocalMonthYear compares civil month/year", () => {
    const ref = new Date(2026, 1, 10);
    expect(isSameLocalMonthYear("2026-02-28", ref)).toBe(true);
    expect(isSameLocalMonthYear("2026-03-01", ref)).toBe(false);
    expect(isSameLocalMonthYear("invalid", ref)).toBe(false);
  });

  it("comparePendingRecurrenceItems orders by due date, then id", () => {
    const a = { id: "a", dueDate: "2026-02-10", monthRef: "2026-02" };
    const b = { id: "b", dueDate: "2026-02-05", monthRef: "2026-02" };
    expect(comparePendingRecurrenceItems(a, b)).toBeGreaterThan(0);
    expect(comparePendingRecurrenceItems({ ...a, id: "a" }, { ...a, id: "b" })).toBeLessThan(0);
  });

  it("filterPendingRecurrenceItemsForCurrentMonth keeps and sorts current month", () => {
    const mk = (id: string, dueDate: string) =>
      ({ id, dueDate, monthRef: dueDate.slice(0, 7) }) as RecurrencePendingItem;
    const out = filterPendingRecurrenceItemsForCurrentMonth(
      [mk("1", "2026-02-20"), mk("2", "2026-03-01"), mk("3", "2026-02-02")],
      new Date(2026, 1, 15),
    );
    expect(out.map((i) => i.id)).toEqual(["3", "1"]);
  });
});

describe("recurrence due dates (Dexie via fake-indexeddb)", () => {
  let scope = "";
  let counter = 0;

  beforeEach(() => {
    counter += 1;
    scope = `test-scope-${counter}`;
  });

  async function generatedDates(startDate: string, dayOfMonth: number, maxCycles: number) {
    const rule = await createRecurrenceRule(
      {
        dayOfMonth,
        recurrenceType: "limited",
        maxCycles,
        template: {
          name: "Conta",
          type: "expense",
          categoryId: "Outros",
          categoryName: "Outros",
          amount: 10,
          startDate,
        },
      },
      scope,
    );
    await reconcileRecurrence(scope, new Date(2026, 0, 10));
    const txs = (await getDexieDb().transactions.toArray()).filter((t) => t.recurrenceRuleId === rule.id);
    return txs.map((t) => t.transactionDate).sort();
  }

  // Intentional (confirmed by the owner): the first generated cycle is the month AFTER startDate's month.
  it("day 31 falls back to last day of shorter months, incl. leap February", async () => {
    // start 2023-12 -> cycles 2024-01 .. 2024-04
    expect(await generatedDates("2023-12-10", 31, 4)).toEqual([
      "2024-01-31",
      "2024-02-29",
      "2024-03-31",
      "2024-04-30",
    ]);
  });

  it("day 31 in a non-leap February becomes 28", async () => {
    expect(await generatedDates("2026-12-10", 31, 3)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  });

  it("monthRef progression crosses the year boundary", async () => {
    expect(await generatedDates("2026-10-15", 15, 4)).toEqual([
      "2026-11-15",
      "2026-12-15",
      "2027-01-15",
      "2027-02-15",
    ]);
  });

  it("listRecurrenceRules exposes nextScheduledDate with the day clamp", async () => {
    await createRecurrenceRule(
      {
        dayOfMonth: 30,
        recurrenceType: "unlimited",
        unlimitedMode: "automatic",
        template: { name: "X", type: "expense", categoryId: "Outros", categoryName: "Outros", amount: 1, startDate: "2026-01-05" },
      },
      scope,
    );
    // reference Jan 2026 -> effective month is Feb 2026 -> day 30 clamps to 28
    const [item] = await listRecurrenceRules(scope, new Date(2026, 0, 10));
    expect(item.nextScheduledDate).toBe("2026-02-28");
  });

  it("a rule with an unparseable startDate does not break reconcile or listing of other rules", async () => {
    const template = { name: "X", type: "expense" as const, categoryId: "Outros", categoryName: "Outros", amount: 1 };
    const good = await createRecurrenceRule(
      { dayOfMonth: 10, recurrenceType: "unlimited", unlimitedMode: "automatic", template: { ...template, startDate: "2026-01-05" } },
      scope,
    );
    const bad = await createRecurrenceRule(
      { dayOfMonth: 10, recurrenceType: "unlimited", unlimitedMode: "automatic", template: { ...template, startDate: "2026-01-05" } },
      scope,
    );
    await getDexieDb().recurrenceRules.update(bad.id, { startDate: "15/03/2026" });

    await expect(reconcileRecurrence(scope, new Date(2026, 0, 10))).resolves.not.toThrow();

    const txs = await getDexieDb().transactions.toArray();
    expect(txs.filter((t) => t.recurrenceRuleId === good.id).length).toBeGreaterThan(0);
    expect(txs.filter((t) => t.recurrenceRuleId === bad.id)).toHaveLength(0);

    const items = await listRecurrenceRules(scope, new Date(2026, 0, 10));
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.id === bad.id)?.nextScheduledDate).toBe("");
    expect(items.find((i) => i.id === good.id)?.nextScheduledDate).toBe("2026-02-10");
  });
});
