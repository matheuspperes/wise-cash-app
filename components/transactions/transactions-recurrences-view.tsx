import { useRecurrenceMutations } from "@/components/transactions/hooks/use-recurrence-mutations";
import { useRecurrencesData } from "@/components/transactions/hooks/use-recurrences-data";
import { RecurrencesPage } from "@/components/recurrences/recurrences-page";

export function TransactionsRecurrencesView() {
  const data = useRecurrencesData();
  const mutations = useRecurrenceMutations();

  return (
    <RecurrencesPage
      editErrorMessage={mutations.editError}
      errorMessage={mutations.actionError ?? data.error}
      isLoading={data.isLoading}
      isSavingEdit={mutations.isSavingEdit}
      isSubmitting={mutations.isSubmitting}
      onCancelPending={mutations.cancelPending}
      onConfirmPending={mutations.confirmPending}
      onDeleteRecurrence={mutations.deactivateRecurrence}
      onSaveEditRecurrence={mutations.saveRecurrenceEdit}
      pendingItems={data.pendingItems}
      recurrenceItems={data.recurrenceItems}
    />
  );
}
