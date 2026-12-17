import Link from "next/link";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardPanel } from "@/components/dashboard/dashboard-panel";
import { Button } from "@/components/ui/button";

const ctaPaddingClasses = "h-10 px-4 py-2 text-sm";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-[76.8rem] flex-col gap-5 px-5 pb-28 pt-5 md:pb-5">
      <DashboardHeader
        controls={(
          <div className="flex w-full flex-wrap items-center justify-end gap-2 md:w-auto md:gap-3">
            <Button
              asChild
              className={`${ctaPaddingClasses} btn-visual-secondary`}
              size="md"
              variant="secondary"
            >
              <Link aria-label="Dados" href="/data">Dados</Link>
            </Button>
            <Button
              asChild
              className={`${ctaPaddingClasses} btn-visual-secondary`}
              size="md"
              variant="secondary"
            >
              <Link aria-label="Transações" href="/transactions?view=history">Transações</Link>
            </Button>
            <Button
              asChild
              className={`${ctaPaddingClasses} btn-visual-secondary`}
              size="md"
              variant="secondary"
            >
              <Link aria-label="Recorrências" href="/transactions?view=recurrences">Recorrências</Link>
            </Button>
            <Button asChild className={`${ctaPaddingClasses} bg-[var(--primary-cta)] text-white shadow-elevated hover:brightness-110`} size="md">
              <Link aria-label="Nova Transação" href="/transactions?view=new">Nova Transação</Link>
            </Button>
          </div>
        )}
      />
      <DashboardPanel />
    </main>
  );
}
