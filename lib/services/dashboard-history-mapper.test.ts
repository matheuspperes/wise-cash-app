import { describe, it, expect } from "vitest";
import {
  buildHistoricalTotalBalance,
  buildMonthlyExpenseHistoryGroups,
  buildMonthlyTransactionHistoryGroups,
  mapTransactionToCurrentMonthRow,
} from "@/lib/services/dashboard-history-mapper";
import type { MonthlyPoint } from "@/lib/repositories/monthly-summary-repository";
import type { TransactionRecord } from "@/lib/repositories/local-finance-contracts";

function point(monthRef: string, income: number, expense: number): MonthlyPoint {
  return { monthRef, month: monthRef, income, expense, net: income - expense };
}

describe("buildHistoricalTotalBalance", () => {
  it("returns zeros and empty period for an empty series", () => {
    expect(buildHistoricalTotalBalance([])).toEqual({
      periodStart: "",
      periodEnd: "",
      totalIncome: 0,
      totalExpense: 0,
      netTotal: 0,
    });
  });

  it("sums income and expense and uses first/last monthRef", () => {
    const result = buildHistoricalTotalBalance([point("2025-12", 100, 40), point("2026-01", 50, 80)]);
    expect(result).toEqual({
      periodStart: "2025-12",
      periodEnd: "2026-01",
      totalIncome: 150,
      totalExpense: 120,
      netTotal: 30,
    });
  });

  it("supports negative net totals", () => {
    expect(buildHistoricalTotalBalance([point("2026-01", 10, 25)]).netTotal).toBe(-15);
  });

  it("uses series order (not sorted) for the period boundaries", () => {
    const result = buildHistoricalTotalBalance([point("2026-02", 1, 1), point("2026-01", 1, 1)]);
    expect(result.periodStart).toBe("2026-02");
    expect(result.periodEnd).toBe("2026-01");
  });
});

describe("history group builders", () => {
  it("delegate to the grouping service", () => {
    const rows = [
      { id: "a", date: "2026-01-02", description: "a", category: "x", type: "income" as const, amount: 1 },
      { id: "b", date: "2025-12-02", description: "b", category: "x", type: "expense" as const, amount: 2 },
    ];
    const groups = buildMonthlyTransactionHistoryGroups(rows);
    expect(groups.map((g) => g.monthRef)).toEqual(["2026-01", "2025-12"]);
    expect(buildMonthlyExpenseHistoryGroups(rows)).toEqual(groups);
  });
});

describe("mapTransactionToCurrentMonthRow", () => {
  const base: TransactionRecord = {
    id: "t1",
    ownerScope: "local" as TransactionRecord["ownerScope"],
    name: "Pagamento",
    nameNormalized: "pagamento",
    type: "income",
    categoryId: "salario",
    categoryName: "salario",
    categoryNameNormalized: "salario",
    amount: 1500.5,
    transactionDate: "2026-01-05",
    recurrenceRuleId: null,
    notesNormalized: "",
    source: "manual",
    status: "active",
    createdAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-01-05T00:00:00.000Z",
  };

  it("maps fields and corrects the category label", () => {
    expect(mapTransactionToCurrentMonthRow(base)).toEqual({
      date: "2026-01-05",
      description: "Pagamento",
      category: "Salário",
      type: "income",
      value: 1500.5,
    });
  });

  it("falls back to categoryId when categoryName is empty", () => {
    expect(mapTransactionToCurrentMonthRow({ ...base, categoryName: "", categoryId: "saude" }).category).toBe("Saúde");
  });

  it("falls back to Outros when both are empty", () => {
    expect(mapTransactionToCurrentMonthRow({ ...base, categoryName: "", categoryId: "" }).category).toBe("Outros");
  });
});
