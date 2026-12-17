import { resolveErrorMessage } from "@/components/transactions/hooks/resolve-error-message";
import { ptBR } from "@/lib/i18n/pt-BR";
import {
  listLocalRecurrencePendingConfirmations,
  listLocalRecurrences,
} from "@/lib/services/local-transactions-gateway";
import { RecurrenceListRow, RecurrencePendingConfirmationRow } from "@/lib/ui/dashboard-history-types";
import { queryKeys } from "@/lib/ui/query-keys";
import { useQuery } from "@tanstack/react-query";

const EMPTY_RECURRENCES: RecurrenceListRow[] = [];
const EMPTY_PENDING: RecurrencePendingConfirmationRow[] = [];

function getRecurrenceStatusLabel(item: { recurrenceType: "limited" | "unlimited"; monthsRemaining: number | null }) {
  if (item.recurrenceType === "unlimited") {
    return "Ilimitada";
  }

  const remaining = Math.max(item.monthsRemaining ?? 0, 0);
  if (remaining === 0) {
    return "Sem ciclos restantes";
  }

  if (remaining === 1) {
    return "1 mês faltante";
  }

  return `${remaining} meses faltantes`;
}

export function useRecurrencesData() {
  const query = useQuery({
    queryKey: queryKeys.recurrences(),
    queryFn: async (): Promise<{ recurrences: RecurrenceListRow[]; pending: RecurrencePendingConfirmationRow[] }> => {
      try {
        const [recurrencesResponse, pendingResponse] = await Promise.all([
          listLocalRecurrences(),
          listLocalRecurrencePendingConfirmations(),
        ]);

        return {
          recurrences: (recurrencesResponse.items ?? []).map((item) => ({
            id: item.id,
            name: item.name,
            categoryName: item.categoryName,
            type: item.type,
            amount: item.amount,
            dayOfMonth: item.dayOfMonth,
            nextScheduledDate: item.nextScheduledDate,
            recurrenceType: item.recurrenceType,
            isActive: item.isActive,
            maxCycles: item.maxCycles,
            generatedCycles: item.generatedCycles,
            monthsRemaining: item.monthsRemaining,
            statusLabel: getRecurrenceStatusLabel(item),
          })),
          pending: pendingResponse.items ?? [],
        };
      } catch (error) {
        throw new Error(resolveErrorMessage(error, ptBR.transactions.loadRecurrences));
      }
    },
  });

  return {
    recurrenceItems: query.isError ? EMPTY_RECURRENCES : query.data?.recurrences ?? EMPTY_RECURRENCES,
    pendingItems: query.isError ? EMPTY_PENDING : query.data?.pending ?? EMPTY_PENDING,
    isLoading: query.isFetching,
    error: query.error?.message ?? null,
  };
}
