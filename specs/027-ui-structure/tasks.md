# Tasks: Estrutura da UI e camada de dados no cliente

**Branch**: `027-ui-structure` · **Spec**: [spec.md](spec.md)

- [ ] T001 [P] (1.4) Centralizar os helpers de mês e data em `lib/formatting/civil-date.ts`, removendo as cópias e adicionando testes.
- [ ] T002 [P] (1.2) Criar `lib/ui/query-keys.ts` e migrar o dashboard, as transações, as recorrências e a importação para `useQuery` com invalidação, aplicar `staleTime: Infinity` e o debounce da busca, e remover `lib/ui/events.ts`.
- [ ] T003 (1.3) Dividir `components/transactions/transactions-page-client.tsx` em hooks e visões. Depende de T002.
- [ ] T004 (5.1) Renderizar no servidor o shell de `/` e de `/data`.
- [ ] T005 (5.2) Criar `app/error.tsx` e `app/global-error.tsx`, ajustar o skeleton do dashboard e o fallback de `/transactions`.
- [ ] T006 Rodar o review (`/code-review`), registrar os cenários manuais em `quickstart.md` e fazer os commits por item.
