import { useHistoryMutations } from "@/components/transactions/hooks/use-history-mutations";
import { useMonthlyHistory, useTransactionsList } from "@/components/transactions/hooks/use-transactions-data";
import { TransactionsFiltersState } from "@/components/transactions/hooks/use-transactions-filters";
import { MonthlyExpenseHistoryAccordion } from "@/components/transactions/monthly-expense-history-accordion";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionHistoryEditDrawer } from "@/components/transactions/transaction-history-edit-drawer";
import { TransactionRows } from "@/components/transactions/transaction-rows";
import { TransactionSearch } from "@/components/transactions/transaction-search";
import { uiText } from "@/lib/i18n/ui-text";

type Props = {
  filterState: TransactionsFiltersState;
};

export function TransactionsHistoryView({ filterState }: Props) {
  const { q, filters, shouldShowFilteredResults, onFilterChange, onSearchChange } = filterState;
  const list = useTransactionsList(filters, q);
  const monthly = useMonthlyHistory();
  const mutations = useHistoryMutations();

  const historyError = monthly.error ?? list.error;

  return (
    <>
      <TransactionSearch value={q} onChange={onSearchChange} />
      <TransactionFilters value={filters} onChange={onFilterChange} />
      {historyError ? <p className="text-sm text-danger">{historyError}</p> : null}
      {mutations.rowActionError ? <p className="text-sm text-danger">{mutations.rowActionError}</p> : null}
      {shouldShowFilteredResults ? (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <h2 className="mb-4 text-xl font-semibold">{uiText.filteredResultsTitle}</h2>
          {!list.items.length ? (
            <p className="text-sm text-muted">{uiText.filteredResultsEmpty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-4 font-medium">{uiText.columnDate}</th>
                    <th className="py-2 pr-4 font-medium">{uiText.columnDescription}</th>
                    <th className="py-2 pr-4 font-medium">{uiText.columnCategory}</th>
                    <th className="py-2 text-right font-medium">{uiText.columnValue}</th>
                    <th className="py-2 pl-4 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  <TransactionRows onDelete={mutations.deleteRow} rows={list.items} />
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
      <MonthlyExpenseHistoryAccordion
        groups={monthly.groups}
        isLoading={monthly.isLoading}
        onDeleteRow={mutations.deleteRow}
        onEditRow={mutations.startEdit}
      />
      <TransactionHistoryEditDrawer
        errorMessage={mutations.editErrorMessage}
        isOpen={Boolean(mutations.editingRow)}
        isSaving={mutations.isSavingEdit}
        onOpenChange={(open) => {
          if (!open) {
            mutations.closeEdit();
          }
        }}
        onSave={mutations.saveEdit}
        successMessage={mutations.editSuccessMessage}
        transaction={mutations.editingRow}
      />
    </>
  );
}
