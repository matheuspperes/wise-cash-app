import { Skeleton } from "@/components/ui/skeleton";

export function TransactionsLoading() {
  return (
    <main aria-busy="true" aria-label="Carregando transações" className="mx-auto flex max-w-[76.8rem] flex-col gap-5 p-5" role="status">
      <Skeleton className="h-[5.5rem] w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <Skeleton className="mb-4 h-7 w-56" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
      </div>
    </main>
  );
}
