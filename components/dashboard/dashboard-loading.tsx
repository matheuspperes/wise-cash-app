import { Skeleton } from "@/components/ui/skeleton";

export function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Carregando dashboard" className="flex flex-col gap-5" role="status">
      <div className="grid items-stretch gap-4 md:grid-cols-2">
        <Skeleton className="h-[9.75rem] w-full rounded-2xl" />
        <Skeleton className="h-[9.75rem] w-full rounded-2xl" />
      </div>
      <div className="-mt-1">
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <Skeleton className="mb-4 h-7 w-56" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
      </div>
    </div>
  );
}
