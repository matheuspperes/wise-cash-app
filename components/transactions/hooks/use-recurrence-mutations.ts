import { resolveErrorMessage } from "@/components/transactions/hooks/resolve-error-message";
import { ptBR } from "@/lib/i18n/pt-BR";
import {
  cancelLocalRecurrencePending,
  confirmLocalRecurrencePending,
  deactivateLocalRecurrence,
  updateLocalRecurrence,
} from "@/lib/services/local-transactions-gateway";
import { useInvalidateFinanceData } from "@/lib/ui/query-keys";
import { useCallback, useState } from "react";
import type { ErrorMessagePair } from "@/components/transactions/hooks/resolve-error-message";

export type RecurrenceEditPayload = {
  dayOfMonth: number;
  recurrenceType: "limited" | "unlimited";
  maxCycles?: number;
  amount: number;
};

export function useRecurrenceMutations() {
  const invalidateFinanceData = useInvalidateFinanceData();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const runAction = useCallback(
    async (action: () => Promise<unknown>, messages: ErrorMessagePair) => {
      setIsSubmitting(true);
      try {
        await action();
        await invalidateFinanceData();
        setActionError(null);
      } catch (error) {
        setActionError(resolveErrorMessage(error, messages));
      } finally {
        setIsSubmitting(false);
      }
    },
    [invalidateFinanceData],
  );

  const confirmPending = useCallback(
    (id: string) => runAction(() => confirmLocalRecurrencePending(id), ptBR.transactions.confirmPending),
    [runAction],
  );

  const cancelPending = useCallback(
    (id: string) => runAction(() => cancelLocalRecurrencePending(id), ptBR.transactions.cancelPending),
    [runAction],
  );

  const deactivateRecurrence = useCallback(
    (id: string) => runAction(() => deactivateLocalRecurrence(id), ptBR.transactions.deactivateRecurrence),
    [runAction],
  );

  const saveRecurrenceEdit = useCallback(
    async (id: string, payload: RecurrenceEditPayload): Promise<boolean> => {
      setIsSavingEdit(true);
      setEditError(null);
      try {
        await updateLocalRecurrence(id, {
          dayOfMonth: payload.dayOfMonth,
          recurrenceType: payload.recurrenceType,
          maxCycles: payload.recurrenceType === "limited" ? payload.maxCycles : undefined,
          template: {
            amount: payload.amount,
          },
        });
        await invalidateFinanceData();
        return true;
      } catch (error) {
        setEditError(resolveErrorMessage(error, ptBR.transactions.saveRecurrence));
        return false;
      } finally {
        setIsSavingEdit(false);
      }
    },
    [invalidateFinanceData],
  );

  return {
    isSubmitting,
    isSavingEdit,
    actionError,
    editError,
    confirmPending,
    cancelPending,
    deactivateRecurrence,
    saveRecurrenceEdit,
  };
}
