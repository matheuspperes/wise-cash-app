import { resolveErrorMessage } from "@/components/transactions/hooks/resolve-error-message";
import { ptBR } from "@/lib/i18n/pt-BR";
import { patchLocalTransaction, removeLocalTransaction } from "@/lib/services/local-transactions-gateway";
import { MonthlyTransactionHistoryRow } from "@/lib/ui/dashboard-history-types";
import { useInvalidateFinanceData } from "@/lib/ui/query-keys";
import { useCallback, useState } from "react";

export type TransactionEditPayload = {
  transactionDate: string;
  description: string;
  categoryId: string;
  type: "income" | "expense";
  amount: number;
  notes?: string;
};

export function useHistoryMutations() {
  const invalidateFinanceData = useInvalidateFinanceData();
  const [rowActionError, setRowActionError] = useState<string | null>(null);
  const [editingRow, setEditingRow] = useState<MonthlyTransactionHistoryRow | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editSuccessMessage, setEditSuccessMessage] = useState<string | null>(null);
  const [editErrorMessage, setEditErrorMessage] = useState<string | null>(null);

  const deleteRow = useCallback(
    async (row: MonthlyTransactionHistoryRow) => {
      try {
        await removeLocalTransaction(row.id);
        if (editingRow?.id === row.id) {
          setEditingRow(null);
        }
        await invalidateFinanceData();
        setRowActionError(null);
      } catch (error) {
        setRowActionError(resolveErrorMessage(error, ptBR.transactions.deleteTransaction));
      }
    },
    [editingRow?.id, invalidateFinanceData],
  );

  const saveEdit = useCallback(
    async (payload: TransactionEditPayload) => {
      if (!editingRow) {
        return;
      }

      setIsSavingEdit(true);
      setEditSuccessMessage(null);
      setEditErrorMessage(null);
      try {
        await patchLocalTransaction(editingRow.id, {
          transactionDate: payload.transactionDate,
          name: payload.description,
          categoryId: payload.categoryId,
          type: payload.type,
          amount: payload.amount,
          notes: payload.notes,
        });

        await invalidateFinanceData();
        setEditSuccessMessage(ptBR.transactions.transactionUpdated);
      } catch (error) {
        setEditErrorMessage(resolveErrorMessage(error, ptBR.transactions.saveTransactionEdit));
      } finally {
        setIsSavingEdit(false);
      }
    },
    [editingRow, invalidateFinanceData],
  );

  const startEdit = useCallback((row: MonthlyTransactionHistoryRow) => {
    setEditingRow(row);
    setEditErrorMessage(null);
    setEditSuccessMessage(null);
  }, []);

  const closeEdit = useCallback(() => {
    setEditingRow(null);
    setEditErrorMessage(null);
    setEditSuccessMessage(null);
  }, []);

  return {
    rowActionError,
    editingRow,
    isSavingEdit,
    editSuccessMessage,
    editErrorMessage,
    deleteRow,
    saveEdit,
    startEdit,
    closeEdit,
  };
}
