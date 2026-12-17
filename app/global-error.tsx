"use client";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "2rem" }}>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 600 }}>Algo deu errado.</h1>
        <p>Ocorreu um erro inesperado na aplicação.</p>
        <button onClick={reset} style={{ padding: "0.5rem 1rem" }} type="button">
          Tentar novamente
        </button>
      </body>
    </html>
  );
}
