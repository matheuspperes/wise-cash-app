import { Suspense } from "react";

import TransactionsPageClient from "@/components/transactions/transactions-page-client";
import { TransactionsLoading } from "@/components/transactions/transactions-loading";

export default function TransactionsPage() {
  return (
    <Suspense fallback={<TransactionsLoading />}>
      <TransactionsPageClient />
    </Suspense>
  );
}
