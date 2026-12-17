import { describe, it, expect } from "vitest";
import {
  groupMonthlyExpenseHistory,
  groupMonthlyTransactionHistory,
  sortExpenseRowsByDateDesc,
} from "@/lib/services/monthly-expense-history";
import type { MonthlyTransactionHistoryRow } from "@/lib/ui/dashboard-history-types";

function row(id: string, date: string): MonthlyTransactionHistoryRow {
  return { id, date, description: id, category: "Outros", type: "expense", amount: 10 };
}

describe("sortExpenseRowsByDateDesc", () => {
  it("sorts newest first without mutating input", () => {
    const input = [row("a", "2026-01-05"), row("b", "2026-03-01"), row("c", "2025-12-31")];
    const sorted = sortExpenseRowsByDateDesc(input);
    expect(sorted.map((r) => r.id)).toEqual(["b", "a", "c"]);
    expect(input.map((r) => r.id)).toEqual(["a", "b", "c"]);
  });

  it("returns an empty array for empty input", () => {
    expect(sortExpenseRowsByDateDesc([])).toEqual([]);
  });
});

describe("groupMonthlyTransactionHistory", () => {
  it("groups by month, newest month first, rows newest first", () => {
    const groups = groupMonthlyTransactionHistory([
      row("a", "2025-12-31"),
      row("b", "2026-01-01"),
      row("c", "2026-01-20"),
      row("d", "2025-12-01"),
    ]);

    expect(groups.map((g) => g.monthRef)).toEqual(["2026-01", "2025-12"]);
    expect(groups[0].rows.map((r) => r.id)).toEqual(["c", "b"]);
    expect(groups[1].rows.map((r) => r.id)).toEqual(["a", "d"]);
  });

  it("adds a label and collapses groups by default", () => {
    const [group] = groupMonthlyTransactionHistory([row("a", "2026-02-10")]);
    expect(group.monthLabel).toBe("FEV/2026");
    expect(group.isCollapsedByDefault).toBe(true);
  });

  it("returns no groups for empty input", () => {
    expect(groupMonthlyTransactionHistory([])).toEqual([]);
  });

  it("legacy alias returns the same result", () => {
    const rows = [row("a", "2026-02-10"), row("b", "2026-01-10")];
    expect(groupMonthlyExpenseHistory(rows)).toEqual(groupMonthlyTransactionHistory(rows));
  });
});
