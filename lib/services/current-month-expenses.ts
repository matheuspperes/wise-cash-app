import { byDateDescThenIdAsc, listTransactions } from "@/lib/repositories/transaction-repository";
import { buildCivilDateFromParts } from "@/lib/formatting/civil-date";
import type { TransactionRecord } from "@/lib/repositories/local-finance-contracts";
import { mapTransactionToCurrentMonthRow } from "@/lib/services/dashboard-history-mapper";
import { CurrentMonthTransactionRow } from "@/lib/ui/dashboard-history-types";

/** Inclusive civil-date bounds ("YYYY-MM-DD") of the month that contains `referenceDate`, or null if invalid. */
export function getCivilMonthBounds(referenceDate: Date): { from: string; to: string } | null {
  if (Number.isNaN(referenceDate.getTime())) {
    return null;
  }

  const year = referenceDate.getFullYear();
  const monthIndex = referenceDate.getMonth();
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return {
    from: buildCivilDateFromParts(year, monthIndex, 1),
    to: buildCivilDateFromParts(year, monthIndex, lastDay),
  };
}

/** Maps already-loaded transactions (any order) to the current-month rows, newest first. */
export function buildCurrentMonthRows(
  transactions: TransactionRecord[],
  referenceDate: Date = new Date(),
): CurrentMonthTransactionRow[] {
  const bounds = getCivilMonthBounds(referenceDate);
  if (!bounds) {
    return [];
  }

  return transactions
    .filter((tx) => tx.transactionDate >= bounds.from && tx.transactionDate <= bounds.to)
    .sort(byDateDescThenIdAsc)
    .map(mapTransactionToCurrentMonthRow);
}

export async function listCurrentMonthTransactionRows(referenceDate: Date = new Date(), ownerScope?: string): Promise<CurrentMonthTransactionRow[]> {
  const bounds = getCivilMonthBounds(referenceDate);
  if (!bounds) {
    return [];
  }

  return buildCurrentMonthRows(await listTransactions({ from: bounds.from, to: bounds.to }, ownerScope), referenceDate);
}
