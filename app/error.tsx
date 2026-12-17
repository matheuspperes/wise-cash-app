"use client";

import { Button } from "@/components/ui/button";
import { uiText } from "@/lib/i18n/ui-text";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <main className="mx-auto flex max-w-[76.8rem] flex-col gap-5 px-5 pb-20 pt-5">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card" role="alert">
        <p className="text-base text-danger">Algo deu errado ao carregar esta tela.</p>
        <Button className="mt-4" onClick={reset} size="sm" variant="secondary">
          {uiText.retry}
        </Button>
      </div>
    </main>
  );
}
