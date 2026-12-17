import { TransactionRows } from "@/components/transactions/transaction-rows";
import { SavedTransactionPayload, TransactionForm } from "@/components/transactions/transaction-form";
import { uiText } from "@/lib/i18n/ui-text";
import { useInvalidateFinanceData } from "@/lib/ui/query-keys";
import { useCallback, useState } from "react";

export function TransactionsNewView() {
  const invalidateFinanceData = useInvalidateFinanceData();
  const [temporaryLaunches, setTemporaryLaunches] = useState<SavedTransactionPayload[]>([]);

  const handleSaved = useCallback(
    async (transaction: SavedTransactionPayload) => {
      setTemporaryLaunches((current) => [transaction, ...current]);
      await invalidateFinanceData();
    },
    [invalidateFinanceData],
  );

  return (
    <>
      <TransactionForm onSaved={handleSaved} />

      {temporaryLaunches.length ? (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <h2 className="mb-4 text-xl font-semibold">{uiText.temporaryLaunchesTitle}</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border text-left">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-muted">
                  <th className="py-2 pr-4 font-medium">{uiText.columnDate}</th>
                  <th className="py-2 pr-4 font-medium">{uiText.columnDescription}</th>
                  <th className="py-2 pr-4 font-medium">{uiText.columnCategory}</th>
                  <th className="py-2 text-right font-medium">{uiText.columnValue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <TransactionRows rows={temporaryLaunches} />
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
