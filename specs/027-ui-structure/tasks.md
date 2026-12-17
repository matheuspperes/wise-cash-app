# Tasks: Estrutura da UI e camada de dados no cliente

**Branch**: `027-ui-structure` Â· **Spec**: [spec.md](spec.md)

- [x] T001 [P] (1.4) Centralizar os helpers de mÃªs e data em `lib/formatting/civil-date.ts`, removendo as cÃ³pias e adicionando testes.
- [x] T002 [P] (1.2) Criar `lib/ui/query-keys.ts` e migrar o dashboard, as transaÃ§Ãµes, as recorrÃªncias e a importaÃ§Ã£o para `useQuery` com invalidaÃ§Ã£o, aplicar `staleTime` de 30 s com refetch ao focar a aba, `retry: false` e o debounce da busca, e remover `lib/ui/events.ts`.
- [x] T003 (1.3) Dividir `components/transactions/transactions-page-client.tsx` em hooks e visÃµes. Depende de T002.
- [x] T004 (5.1) Renderizar no servidor o shell de `/` e de `/data`.
- [x] T005 (5.2) Criar `app/error.tsx` e `app/global-error.tsx`, ajustar o skeleton do dashboard e o fallback de `/transactions`.
- [x] T006 Rodar o review (`/code-review`), registrar os cenÃ¡rios manuais em `quickstart.md` e fazer os commits por item.
