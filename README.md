# Wise Cash

Aplicativo pessoal de finanças, **local-first**: todos os dados ficam no navegador (IndexedDB via Dexie), sem servidor. A interface é em português do Brasil e os valores são em BRL (R$).

## Funcionalidades

- **Dashboard** (`/`): resumo do mês, saldo, gráfico de histórico/previsões mensais, despesas do mês.
- **Transações** (`/transactions`): criar, editar (drawer), excluir (exclusão lógica), filtrar (tipo, categoria, período), buscar e consultar o histórico agrupado por mês.
- **Recorrências**: regra com dia do mês, **limitada** (N meses) ou **ilimitada**; a ilimitada pode ser **automática** ou **manual**. Gerenciadas na visão "Recorrências" de `/transactions`, onde também ficam as instâncias pendentes para confirmar ou cancelar.
- **Importação/exportação CSV** (`/data`): download de modelo, exportação, prévia com erros por linha, mapeamento de categorias desconhecidas e detecção de duplicatas.
- **Tema**: escuro por padrão, via `next-themes` (`data-theme`), com tokens claro/escuro em `app/globals.css` e `lib/theme/tokens.ts`.

## Stack

Next.js 15 (App Router), React 18, TypeScript (strict), Tailwind CSS 3, primitivos estilo shadcn/Radix, TanStack Query 5, Dexie 4 (IndexedDB), React Hook Form + Zod, Recharts, framer-motion, next-themes, lucide-react.

## Como rodar

Requisitos: Node.js LTS e npm (nenhuma versão fixa é declarada no repositório).

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

Não há backend nem variáveis de ambiente: o app persiste os dados localmente no navegador.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Serve o build de produção |
| `npm run lint` | ESLint (`next lint`) |
| `npm run typecheck` | Checagem de tipos (`tsc --noEmit`) |
| `npm run check` | Lint + tipos + testes |
| `npm test` | Testes (`vitest run`) |
| `npm run test:watch` | Testes em modo watch |
| `npx vitest run lib/formatting/civil-date.test.ts` | Um único arquivo de teste |
| `npx vitest run -t "nome"` | Testes filtrados por nome |

## Arquitetura resumida

- **Páginas**: `app/page.tsx` (dashboard), `app/transactions`, `app/data`.
- **Camadas**: `components/` (client components) → TanStack Query → `lib/services` → `lib/repositories` → Dexie (`lib/storage/dexie-db.ts`, banco `wise-cash-db`). Validação com Zod em `lib/validation`.
- **Particionamento**: registros separados por `ownerScope` (`lib/storage/scoped-db.ts`, padrão `"anonymous"`).
- **Datas civis**: datas são strings `YYYY-MM-DD` e meses `YYYY-MM`, sem fuso; use sempre `lib/formatting/civil-date.ts` em vez de `new Date("YYYY-MM-DD")` ou `toISOString()`.
- **Dinheiro**: `amount` é número positivo em reais; o tipo (`income`/`expense`) define o sinal.
- **Sem backend**: não há rotas `app/api`; todo acesso a dados é no cliente.

## Fluxos

```mermaid
flowchart TD
    D["Dashboard"] --> NT["Nova transação"]
    D --> T["Transações"]
    D --> DT["Dados"]

    subgraph CRIAR["Criar transação"]
        NT --> TIPO{"Recorrente?"}
        TIPO -->|"Não"| SALVA["Salva transação simples"]
        TIPO -->|"Sim"| REGRA["Configurar regra: dia do mês"]
        REGRA --> MODO{"Tipo da regra"}
        MODO -->|"Limitada: N meses"| AUTO["Instâncias mensais geradas automaticamente"]
        MODO -->|"Ilimitada: automática"| AUTO
        MODO -->|"Ilimitada: manual"| PEND["Instância mensal pendente"]
        AUTO --> GERA["Gera a transação do mês"]
        PEND --> DEC{"Ação na visão Recorrências"}
        DEC -->|"Confirmar"| GERA
        DEC -->|"Cancelar"| CANC["Instância cancelada"]
    end

    subgraph GERIR["Gerenciar transações"]
        T --> FILTRA["Filtrar e buscar"]
        FILTRA --> ACAO{"Ação"}
        ACAO -->|"Editar"| EDIT["Drawer de edição"]
        ACAO -->|"Excluir"| EXCL["Exclusão lógica"]
    end

    subgraph CSV["Importar e exportar CSV"]
        DT --> EXP["Exportar CSV"]
        DT --> MOD["Baixar modelo"]
        DT --> IMP["Importar CSV"]
        IMP --> PREV["Prévia da importação"]
        PREV --> ERR{"Erros por linha?"}
        ERR -->|"Sim"| CORR["Corrigir o arquivo e reenviar"]
        ERR -->|"Categoria desconhecida"| MAP["Mapear categorias"]
        MAP --> PREV
        ERR -->|"Não"| CONF["Confirmar importação"]
        CONF --> DUP["Duplicatas ignoradas"]
        DUP --> EVT["Evento de mutação"]
    end

    SALVA --> EVT
    GERA --> EVT
    EDIT --> EVT
    EXCL --> EVT
    EVT --> ATUAL["Dashboard e Transações atualizam"]
```

Notas verificáveis: recorrências limitadas e ilimitadas automáticas geram a transação direto (`ensureAutomaticOrLimitedOccurrence`); somente a ilimitada manual cria instância `pending`. Linhas duplicadas aparecem como erro na prévia e, na confirmação, as que ainda coincidirem com transações existentes são puladas.

Camada de dados:

```mermaid
flowchart LR
    UI["Componentes React"] --> RQ["TanStack Query"]
    RQ --> SV["lib/services"]
    SV --> RP["lib/repositories"]
    RP --> DX["Dexie (IndexedDB)"]
    SV --> VL["lib/validation (Zod)"]
    DX --- ST["transactions, recurrenceRules, recurrenceInstances, meta"]
```

## Testes e validação

- **Lógica em `lib/`**: testes automatizados com Vitest, ao lado do código (`*.test.ts`). Rode com `npm test`.
- **Interface**: validação manual por cenários em `manual-validation/<feature>/`.
- Regras do projeto na constituição: `.specify/memory/constitution.md`.
- Antes de abrir um PR: `npm run check`.

## Fluxo de desenvolvimento

O projeto segue o [GitHub spec-kit](https://github.com/github/spec-kit):

- Cada funcionalidade tem uma branch `NNN-nome` (ex.: `026-ui-consistency`) e artefatos em `specs/NNN-nome/` (`spec.md`, `plan.md`, `tasks.md`, entre outros).
- Templates em `.specify/templates/`; scripts em `.specify/scripts/powershell/`.
- Agentes e prompts `/speckit.*` em `.github/agents/` e `.github/prompts/`.
- Documentação de ambiente e stack em `docs/ambience/`.
