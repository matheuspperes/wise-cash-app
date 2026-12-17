# Spec: Estrutura da UI e camada de dados no cliente

**Branch**: `027-ui-structure`
**Origem**: fase 3 do plano de melhorias (itens 1.2, 1.3, 1.4, 5.1, 5.2)
**Tipo**: refatoração. O comportamento visível não muda, com duas exceções: a busca passa a ter debounce, e as telas ganham estados de erro e de carregamento.

## Problema
- Dashboard, transações e importação ficam sincronizados por um evento global (`window`). Um service de `lib/` também dispara esse evento.
- A página de transações carrega os dados à mão, com vários `useState`.
- `transactions-page-client.tsx` tem 602 linhas e mistura dados, visões e formulários.
- Os helpers de mês e data aparecem duplicados em vários módulos.
- As páginas são renderizadas inteiras no cliente.
- Não existe tela de erro, e os skeletons não reproduzem o layout final.

## Requisitos
- **R1 (1.2):** toda leitura de dados de finanças passa por TanStack Query, com chaves centralizadas em `lib/ui/query-keys.ts`.
  - Toda mutação invalida as consultas com o prefixo `["wise-cash"]`.
  - Usar `staleTime` de 30 s, refetch ao focar a aba e `retry: false` (decidido no review).
  - A busca textual tem debounce de cerca de 200 ms.
  - `lib/ui/events.ts` deixa de existir.
- **R2 (1.3):** `transactions-page-client.tsx` é dividido em hooks de dados e em um componente por visão (lista, recorrências e nova). A meta é que nenhum arquivo passe de cerca de 250 linhas.
- **R3 (1.4):** `lib/formatting/civil-date.ts` é a única fonte de `shiftMonthRef`, `monthRefToDate` e `toMonthRef` e da extração de mês, com testes Vitest.
- **R4 (5.1):** o `<main>`, o header e a navegação do dashboard e de `/data` são renderizados no servidor. Só os painéis interativos ficam no cliente.
- **R5 (5.2):**
  - `app/error.tsx` com o botão "Tentar novamente".
  - `app/global-error.tsx`.
  - O skeleton do dashboard reproduz o layout final.
  - `/transactions` usa um skeleton no lugar do texto de fallback.

## Fora de escopo
- Mudanças visuais e novas funcionalidades.
- Mudanças no modelo de dados.
- Os itens da fase 4: limites de CSV, CSP, bundle, CI, ESLint flat config, tratamento de erros tipados e a camada de domínio.

## Critérios de aceite
- `npm run check` e `npm run build` passam.
- Os testes de caracterização (`data-access-characterization`) passam sem atualizar os snapshots.
- Os cenários manuais de `quickstart.md` foram validados no navegador.
