import "fake-indexeddb/auto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { TransactionRecord } from "@/lib/repositories/local-finance-contracts";
import { getMonthlySummary, getMonthlySummaryContext, listFullTransactionsHistoryRows } from "@/lib/repositories/monthly-summary-repository";
import { createTransaction, listTransactions, softDeleteTransaction } from "@/lib/repositories/transaction-repository";
import { listCurrentMonthTransactionRows } from "@/lib/services/current-month-expenses";
import { getLocalDashboardSummary } from "@/lib/services/local-dashboard-summary";
import { createRecurrenceRule } from "@/lib/services/recurrence-service";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";

// Characterization tests: pin the observable outputs of the data-access layer so that
// read-path optimizations can be verified as behavior-preserving.

const SCOPE = "characterization-scope";
const ruleLabels = new Map<string, string>();

type SeedTx = { id: string; name: string; type: "income" | "expense"; cat: string; amount: number; date: string; notes?: string };

const SEED: SeedTx[] = [
  { id: "t01", name: "Salario dez", type: "income", cat: "Salário", amount: 5000, date: "2026-12-05" },
  { id: "t02", name: "Mercado", type: "expense", cat: "Alimentação", amount: 320.5, date: "2026-12-10", notes: "semana 2" },
  { id: "t03", name: "Cinema", type: "expense", cat: "Lazer", amount: 45, date: "2026-12-12" },
  { id: "t04", name: "Salario nov", type: "income", cat: "Salário", amount: 5000, date: "2026-11-05" },
  { id: "t05", name: "Aluguel nov", type: "expense", cat: "Moradia", amount: 1800, date: "2026-11-30" },
  { id: "t06", name: "Fim de ano", type: "expense", cat: "Presentes", amount: 700, date: "2026-12-31" },
  { id: "t07", name: "Ano novo", type: "income", cat: "Extra", amount: 250, date: "2027-01-01" },
  { id: "t08", name: "Dez antigo", type: "expense", cat: "Alimentação", amount: 99.9, date: "2025-12-31" },
  { id: "t09", name: "Jan antigo", type: "income", cat: "Salário", amount: 4000, date: "2026-01-01" },
  { id: "t10", name: "Fev", type: "expense", cat: "Saúde", amount: 150, date: "2026-02-28" },
  { id: "t11", name: "Apagada", type: "expense", cat: "Lazer", amount: 9999, date: "2026-12-15" },
  { id: "t12", name: "Apagada nov", type: "income", cat: "Extra", amount: 8888, date: "2026-11-15" },
];

// Same-date entries to pin tie ordering explicitly.
const TIES: SeedTx[] = [
  { id: "tie-a", name: "Empate A", type: "expense", cat: "Outros", amount: 1, date: "2026-10-20" },
  { id: "tie-b", name: "Empate B", type: "expense", cat: "Outros", amount: 2, date: "2026-10-20" },
  { id: "tie-c", name: "Empate C", type: "income", cat: "Outros", amount: 3, date: "2026-10-20" },
];

function stable(rows: Array<Record<string, unknown>>) {
  return rows.map((row) => {
    const copy = { ...row };
    delete copy.createdAt;
    delete copy.updatedAt;
    const rid = copy.recurrenceRuleId;
    if (typeof rid === "string") {
      copy.recurrenceRuleId = ruleLabels.get(rid) ?? "unknown-rule";
    }
    if (copy.source === "recurrence_generated" && typeof copy.id === "string") {
      copy.id = "generated";
    }
    return copy;
  });
}

async function seed() {
  for (const item of [...SEED, ...TIES]) {
    await createTransaction({
      id: item.id,
      ownerScope: SCOPE,
      name: item.name,
      type: item.type,
      categoryId: item.cat,
      categoryName: item.cat,
      amount: item.amount,
      transactionDate: item.date,
      recurrenceRuleId: null,
      notes: item.notes,
      source: "manual",
      status: "active",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    } satisfies Omit<TransactionRecord, "nameNormalized" | "categoryNameNormalized" | "notesNormalized">);
  }
  await softDeleteTransaction("t11", SCOPE);
  await softDeleteTransaction("t12", SCOPE);

  const mk = async (label: string, input: Parameters<typeof createRecurrenceRule>[0]) => {
    const rule = await createRecurrenceRule(input, SCOPE);
    ruleLabels.set(rule.id, label);
  };
  await mk("limited-3", {
    dayOfMonth: 7,
    recurrenceType: "limited",
    maxCycles: 3,
    template: { name: "Parcela", type: "expense", categoryId: "Compras", categoryName: "Compras", amount: 100, startDate: "2026-10-07" },
  });
  await mk("unlimited-auto", {
    dayOfMonth: 31,
    recurrenceType: "unlimited",
    unlimitedMode: "automatic",
    template: { name: "Streaming", type: "expense", categoryId: "Lazer", categoryName: "Lazer", amount: 30, startDate: "2026-11-15" },
  });
  await mk("unlimited-manual", {
    dayOfMonth: 20,
    recurrenceType: "unlimited",
    unlimitedMode: "manual",
    template: { name: "Academia", type: "expense", categoryId: "Saúde", categoryName: "Saúde", amount: 120, startDate: "2026-11-01" },
  });
}

beforeAll(async () => {
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  };
  g.window = globalThis;
  setActiveOwnerScope(SCOPE);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 17, 12, 0, 0));
  await seed();
});

afterAll(() => {
  vi.useRealTimers();
});

describe("characterization: listTransactions", () => {
  it("no filters", async () => {
    expect(stable(await listTransactions({}, SCOPE))).toMatchSnapshot();
  });
  it("type filter", async () => {
    expect(stable(await listTransactions({ type: "income" }, SCOPE))).toMatchSnapshot();
  });
  it("categoryId filter (accent-insensitive)", async () => {
    expect(stable(await listTransactions({ categoryId: "Alimentação" }, SCOPE))).toMatchSnapshot();
    expect(stable(await listTransactions({ categoryId: "Salário" }, SCOPE))).toMatchSnapshot();
  });
  it("from / to / both, inclusive bounds", async () => {
    expect(stable(await listTransactions({ from: "2026-11-30" }, SCOPE))).toMatchSnapshot();
    expect(stable(await listTransactions({ to: "2026-01-01" }, SCOPE))).toMatchSnapshot();
    expect(stable(await listTransactions({ from: "2026-12-01", to: "2026-12-31" }, SCOPE))).toMatchSnapshot();
    expect(stable(await listTransactions({ from: "2026-12-31", to: "2027-01-01", type: "income" }, SCOPE))).toMatchSnapshot();
  });
  it("excludes deleted transactions and other scopes", async () => {
    const all = await listTransactions({}, SCOPE);
    expect(all.some((t) => t.id === "t11" || t.id === "t12")).toBe(false);
    expect(await listTransactions({}, "characterization-empty-scope")).toEqual([]);
  });
  it("orders by date desc; pins tie order", async () => {
    const all = await listTransactions({}, SCOPE);
    const dates = all.map((t) => t.transactionDate);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(all.filter((t) => t.transactionDate === "2026-10-20").map((t) => t.id)).toMatchSnapshot();
  });
});

describe("characterization: current month and monthly summary", () => {
  it("listCurrentMonthTransactionRows", async () => {
    expect(stable(await listCurrentMonthTransactionRows(new Date(2026, 11, 17), SCOPE) as never)).toMatchSnapshot();
    expect(stable(await listCurrentMonthTransactionRows(new Date(2026, 9, 1), SCOPE) as never)).toMatchSnapshot();
    expect(stable(await listCurrentMonthTransactionRows(new Date(2027, 0, 31), SCOPE) as never)).toMatchSnapshot();
  });
  it("getMonthlySummary variants", async () => {
    expect(await getMonthlySummary(null, SCOPE)).toMatchSnapshot();
    expect(await getMonthlySummary(12, SCOPE)).toMatchSnapshot();
    expect(await getMonthlySummary(3, SCOPE)).toMatchSnapshot();
  });
  it("getMonthlySummaryContext and full history rows", async () => {
    expect(await getMonthlySummaryContext(null, SCOPE)).toMatchSnapshot();
    expect(stable(await listFullTransactionsHistoryRows(SCOPE) as never)).toMatchSnapshot();
  });
});

describe("characterization: getLocalDashboardSummary", () => {
  function normalizeSummary(summary: Awaited<ReturnType<typeof getLocalDashboardSummary>>) {
    return {
      ...summary,
      currentMonthTransactions: stable(summary.currentMonthTransactions as never),
      currentMonthExpenses: stable(summary.currentMonthExpenses as never),
      recurrencePendingConfirmations: summary.recurrencePendingConfirmations.map((p) => ({
        ...p,
        id: "pending",
        recurrenceRuleId: ruleLabels.get(p.recurrenceRuleId) ?? "unknown-rule",
      })),
      fullTransactionsHistoryGroups: JSON.parse(JSON.stringify(summary.fullTransactionsHistoryGroups, (k, v) => (k === "id" && typeof v === "string" && v.length > 20 ? "generated" : k === "recurrenceRuleId" && typeof v === "string" ? (ruleLabels.get(v) ?? v) : v))),
      fullExpenseHistoryGroups: undefined,
    };
  }

  for (const mode of ["historico", "previsoes"] as const) {
    for (const months of [1, 6, 12]) {
      it(`mode=${mode} months=${months}`, async () => {
        const summary = await getLocalDashboardSummary(months, mode);
        expect(summary.fullExpenseHistoryGroups).toBe(summary.fullTransactionsHistoryGroups);
        expect(summary.currentMonthExpenses).toBe(summary.currentMonthTransactions);
        expect(normalizeSummary(summary)).toMatchSnapshot();
      });
    }
  }
});
