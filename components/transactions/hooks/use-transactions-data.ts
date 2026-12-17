import { resolveErrorMessage } from "@/components/transactions/hooks/resolve-error-message";
import { ptBR } from "@/lib/i18n/pt-BR";
import { getLocalDashboardSummary } from "@/lib/services/local-dashboard-summary";
import { listLocalTransactions } from "@/lib/services/local-transactions-gateway";
import { MonthlyExpenseHistoryGroup } from "@/lib/ui/dashboard-history-types";
import { queryKeys } from "@/lib/ui/query-keys";
import { TransactionsFilterState } from "@/lib/ui/transactions-filter-activation";
import { useDebouncedValue } from "@/lib/ui/use-debounced-value";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export type TransactionListItem = {
  id: string;
  name: string;
  type: "income" | "expense";
  categoryName: string;
  amount: number;
  transactionDate: string;
};

const SEARCH_DEBOUNCE_MS = 200;
const MONTHLY_HISTORY_MONTHS = 12;
const EMPTY_ITEMS: TransactionListItem[] = [];
const EMPTY_GROUPS: MonthlyExpenseHistoryGroup[] = [];

export function useTransactionsList(filters: TransactionsFilterState, q: string) {
  const debouncedQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);

  const query = useQuery({
    queryKey: queryKeys.transactions({
      q: debouncedQ || undefined,
      type: filters.type,
      categoryId: filters.categoryId,
      from: filters.from,
      to: filters.to,
    }),
    queryFn: async (): Promise<TransactionListItem[]> => {
      try {
        const response = await listLocalTransactions({
          q: debouncedQ || undefined,
          type: filters.type,
          categoryId: filters.categoryId,
          from: filters.from,
          to: filters.to,
        });
        return response.items ?? [];
      } catch (error) {
        throw new Error(resolveErrorMessage(error, ptBR.transactions.loadTransactions));
      }
    },
  });

  const items = useMemo(
    () => (query.isError ? EMPTY_ITEMS : query.data ?? EMPTY_ITEMS),
    [query.isError, query.data],
  );

  return { items, error: query.error?.message ?? null };
}

export function useMonthlyHistory() {
  const query = useQuery({
    queryKey: queryKeys.monthlyHistory(MONTHLY_HISTORY_MONTHS),
    queryFn: async (): Promise<MonthlyExpenseHistoryGroup[]> => {
      try {
        const json = await getLocalDashboardSummary(MONTHLY_HISTORY_MONTHS);
        return json.fullTransactionsHistoryGroups ?? json.fullExpenseHistoryGroups ?? [];
      } catch (error) {
        throw new Error(resolveErrorMessage(error, ptBR.transactions.loadMonthlyHistory));
      }
    },
  });

  const groups = useMemo(
    () => (query.isError ? EMPTY_GROUPS : query.data ?? EMPTY_GROUPS),
    [query.isError, query.data],
  );

  return { groups, isLoading: query.isFetching, error: query.error?.message ?? null };
}
