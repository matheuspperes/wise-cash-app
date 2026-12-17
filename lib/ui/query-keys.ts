import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export type TransactionsQueryFilters = {
  q?: string;
  type?: "income" | "expense";
  categoryId?: string;
  from?: string;
  to?: string;
};

// Every key shares the "wise-cash" prefix so a single invalidation of `queryKeys.all`
// refreshes all screens after any local data mutation.
export const queryKeys = {
  all: ["wise-cash"] as const,
  dashboardSummary: (months: number, viewMode: string) => ["wise-cash", "dashboard-summary", months, viewMode] as const,
  monthlyHistory: (months: number) => ["wise-cash", "monthly-history", months] as const,
  transactions: (filters: TransactionsQueryFilters) => ["wise-cash", "transactions", filters] as const,
  recurrences: () => ["wise-cash", "recurrences"] as const,
};

export function useInvalidateFinanceData() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.all }),
    [queryClient],
  );
}
