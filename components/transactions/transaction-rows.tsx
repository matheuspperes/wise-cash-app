import { TransactionListItem } from "@/components/transactions/hooks/use-transactions-data";
import { SavedTransactionPayload } from "@/components/transactions/transaction-form";
import { formatCurrencyBRL, formatDateBR } from "@/lib/formatting/ptbr";
import { MonthlyTransactionHistoryRow } from "@/lib/ui/dashboard-history-types";

type TransactionRowsProps = {
  rows: TransactionListItem[] | SavedTransactionPayload[];
  onDelete?: (row: MonthlyTransactionHistoryRow) => void | Promise<void>;
};

export function TransactionRows({ rows, onDelete }: TransactionRowsProps) {
  return (
    <>
      {rows.map((item) => (
        <tr className="text-sm" key={item.id}>
          <td className="whitespace-nowrap py-2 pr-4">{formatDateBR(item.transactionDate)}</td>
          <td className="py-2 pr-4">{item.name}</td>
          <td className="py-2 pr-4">{item.categoryName}</td>
          <td className={item.type === "income" ? "whitespace-nowrap py-2 text-right font-semibold text-emerald-400" : "whitespace-nowrap py-2 text-right font-semibold text-danger"}>
            {item.type === "income" ? "+" : "-"}{formatCurrencyBRL(item.amount)}
          </td>
          {onDelete ? (
            <td className="whitespace-nowrap py-2 text-right">
              <button
                className="rounded-md border border-border/70 px-2 py-1 text-xs text-muted transition-colors hover:bg-surface-alt hover:text-foreground"
                onClick={() => {
                  void onDelete({
                    id: item.id,
                    date: item.transactionDate,
                    description: item.name,
                    category: item.categoryName,
                    type: item.type,
                    amount: item.amount,
                    notes: "",
                  });
                }}
                type="button"
              >
                Excluir
              </button>
            </td>
          ) : null}
        </tr>
      ))}
    </>
  );
}
