import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DataPageClient } from "@/components/data/data-page-client";

export default function DataImportPage() {
  return (
    <main className="mx-auto flex max-w-[76.8rem] flex-col gap-5 px-5 pb-20 pt-5">
      <DashboardHeader title="Dados" />
      <DataPageClient />
    </main>
  );
}
