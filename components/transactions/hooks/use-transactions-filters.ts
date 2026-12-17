import { hasActiveFilterCriteria, hasFilterStateChanged, TransactionsFilterState } from "@/lib/ui/transactions-filter-activation";
import { useCallback, useMemo, useState } from "react";

export function useTransactionsFilters() {
  const [hasUserEditedFilter, setHasUserEditedFilter] = useState(false);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<TransactionsFilterState>({});

  const hasActiveFilters = useMemo(() => hasActiveFilterCriteria(filters, q), [filters, q]);
  const shouldShowFilteredResults = hasUserEditedFilter && hasActiveFilters;

  const onFilterChange = useCallback((next: TransactionsFilterState) => {
    setFilters((current) => {
      if (hasFilterStateChanged(current, next)) {
        setHasUserEditedFilter(true);
      }
      return next;
    });
  }, []);

  const onSearchChange = useCallback((next: string) => {
    setQ(next);
    setHasUserEditedFilter(true);
  }, []);

  return { q, filters, shouldShowFilteredResults, onFilterChange, onSearchChange };
}

export type TransactionsFiltersState = ReturnType<typeof useTransactionsFilters>;
