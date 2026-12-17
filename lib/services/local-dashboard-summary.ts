import { buildFullTransactionsHistoryRows, buildMonthlySummaryContext } from "@/lib/repositories/monthly-summary-repository";
import { listTransactions } from "@/lib/repositories/transaction-repository";
import { buildCurrentMonthRows } from "@/lib/services/current-month-expenses";
import { buildHistoricalTotalBalance, buildMonthlyTransactionHistoryGroups } from "@/lib/services/dashboard-history-mapper";
import { selectSeriesWindowByMode } from "@/lib/services/dashboard-series-window";
import { listPendingRecurrenceInstances, reconcileRecurrence } from "@/lib/services/recurrence-service";
import { toLocalCivilMonthRef } from "@/lib/formatting/civil-date";
import { clearLocalFunctionalData } from "@/lib/storage/dexie-db";
import { StorageUnavailableError, assertLocalStorageAvailable } from "@/lib/storage/local-storage-health";
import { getActiveOwnerScope } from "@/lib/storage/scoped-db";
import { DASHBOARD_VIEW_MODE_DEFAULT, DashboardViewMode } from "@/lib/ui/dashboard-view-mode";

function mapStorageError(error: unknown): never {
  if (error instanceof StorageUnavailableError) {
    throw error;
  }

  throw new Error("Não foi possível acessar o resumo local do dashboard.");
}

export type DashboardRefreshContract = {
  invalidateMonthlySummary: true;
  invalidateHistory: true;
};

export function getDashboardRefreshContract(): DashboardRefreshContract {
  return {
    invalidateMonthlySummary: true,
    invalidateHistory: true,
  };
}

export async function reconcileAfterRecurrenceMutation(ownerScope = getActiveOwnerScope()) {
  try {
    assertLocalStorageAvailable();
    await reconcileRecurrence(ownerScope);
  } catch (error) {
    return mapStorageError(error);
  }
}

export async function getLocalDashboardSummary(months: number, mode: DashboardViewMode = DASHBOARD_VIEW_MODE_DEFAULT) {
  try {
    assertLocalStorageAvailable();
    const ownerScope = getActiveOwnerScope();
    await reconcileRecurrence(ownerScope);
    // Single read of the owner's transactions; every derived view below reuses this list.
    const transactions = await listTransactions({}, ownerScope);
    const summaryContext = buildMonthlySummaryContext(transactions, null);
    const now = new Date();
    const currentMonthRef = toLocalCivilMonthRef(now);
    const currentMonthPoint = summaryContext.series.find((point) => point.monthRef === currentMonthRef) ?? {
      monthRef: currentMonthRef,
      month: "",
      income: 0,
      expense: 0,
      net: 0,
    };
    const areaSeries = selectSeriesWindowByMode(summaryContext.series, months, mode);
    const historicalBalance = buildHistoricalTotalBalance(areaSeries);
    const currentMonthTransactions = buildCurrentMonthRows(transactions, now);
    const fullTransactionsHistoryRows = buildFullTransactionsHistoryRows(transactions);
    const recurrencePendingConfirmations = await listPendingRecurrenceInstances(ownerScope);
    const fullTransactionsHistoryGroups = buildMonthlyTransactionHistoryGroups(fullTransactionsHistoryRows);

    return {
      currentMonth: currentMonthPoint.month,
      netBalance: currentMonthPoint.net,
      totals: { income: currentMonthPoint.income, expense: currentMonthPoint.expense },
      historicalBalance,
      currentMonthTransactions,
      currentMonthExpenses: currentMonthTransactions,
      recurrencePendingConfirmations,
      fullTransactionsHistoryGroups,
      fullExpenseHistoryGroups: fullTransactionsHistoryGroups,
      areaSeries,
    };
  } catch (error) {
    return mapStorageError(error);
  }
}

export async function resetLocalFunctionalData() {
  try {
    assertLocalStorageAvailable();
    await clearLocalFunctionalData();
  } catch (error) {
    return mapStorageError(error);
  }
}
