"use client";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { useTransactionsFilters } from "@/components/transactions/hooks/use-transactions-filters";
import { TransactionsHistoryView } from "@/components/transactions/transactions-history-view";
import { TransactionsNewView } from "@/components/transactions/transactions-new-view";
import { TransactionsRecurrencesView } from "@/components/transactions/transactions-recurrences-view";
import { Button } from "@/components/ui/button";
import { uiText } from "@/lib/i18n/ui-text";
import { parseTransactionsView } from "@/lib/ui/transactions-view";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const HISTORY_VIEW_HREF = "/transactions?view=history";
const NEW_VIEW_HREF = "/transactions?view=new";
const RECURRENCES_VIEW_HREF = "/transactions?view=recurrences";
const NAV_BUTTON_CLASS = "h-10 border border-border/80 bg-surface-alt text-foreground shadow-card hover:bg-surface";

export default function TransactionsPageClient() {
  const searchParams = useSearchParams();
  const view = parseTransactionsView(searchParams.get("view"));
  const filterState = useTransactionsFilters();

  return (
    <main className="mx-auto flex max-w-[76.8rem] flex-col gap-5 p-5">
      <DashboardHeader
        controls={(
          <div className="flex w-full flex-wrap items-center justify-end gap-2 md:w-auto md:gap-3">
            <Button asChild className={NAV_BUTTON_CLASS} size="md" variant="secondary">
              <Link href="/">Voltar ao Dashboard</Link>
            </Button>
            <Button asChild className={NAV_BUTTON_CLASS} size="md" variant="secondary">
              <Link href={HISTORY_VIEW_HREF}>Transações</Link>
            </Button>
            <Button asChild className={NAV_BUTTON_CLASS} size="md" variant="secondary">
              <Link href={RECURRENCES_VIEW_HREF}>Recorrências</Link>
            </Button>
            <Button asChild className="h-10 bg-[var(--primary-cta)] px-4 text-sm text-white shadow-elevated hover:brightness-110" size="md">
              <Link href={NEW_VIEW_HREF}>Nova Transação</Link>
            </Button>
          </div>
        )}
        title={uiText.transactions}
      />

      {view === "recurrences" ? <TransactionsRecurrencesView /> : null}
      {view === "new" ? <TransactionsNewView /> : null}
      {view === "history" ? <TransactionsHistoryView filterState={filterState} /> : null}
    </main>
  );
}
