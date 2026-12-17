# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Role

Act as an expert FullStack professional: Next.js/React/TypeScript front end, the client-side data layer
(TanStack Query, Dexie/IndexedDB) and the build/lint/test tooling.

## Commands

```bash
npm run dev         # next dev
npm run build       # next build
npm run lint        # next lint (next/core-web-vitals + next/typescript)
npm run typecheck   # tsc --noEmit (strict)
npm run check       # lint + typecheck + tests
npm test            # vitest run (all lib/**/*.test.ts)
npm run test:watch  # vitest watch mode
npx vitest run lib/formatting/civil-date.test.ts   # single test file
npx vitest run -t "maps limited recurrence"        # single test by name
```

Tests use **Vitest** (`vitest.config.mts`): node environment, `@/` alias, and `TZ=America/Sao_Paulo` forced so
civil-date timezone shifts show up. Tests are colocated as `lib/**/*.test.ts`; Dexie-backed code is tested with
`import "fake-indexeddb/auto"` plus a unique `ownerScope` per test (see `lib/services/recurrence-service.test.ts`).
Per the constitution (principle V), new or changed logic in `lib/` MUST ship with tests and `npm test` must pass;
UI is still validated manually via `manual-validation/<feature>/scenario-*.md`. The config aliases `vitest` to
the copy the CLI was launched from: on Windows a lowercase `c:` cwd otherwise loads two `vitest` copies and every
suite fails with "failed to find the current suite". Keep that alias if you touch the config.

## Architecture

Next.js 15 App Router, React 18, TypeScript strict, path alias `@/*` -> repo root. Tailwind + shadcn-style
primitives (`components.json`, style `default`, base color slate; primitives in `components/ui`). Dark/light via
`next-themes`. Pages: `app/page.tsx` (dashboard), `app/transactions`, `app/data` (CSV import/export).

**Data is local-first; there is no backend** (no API routes, no env vars). The app persists everything in
the browser via Dexie/IndexedDB (`lib/storage/dexie-db.ts`, DB name `wise-cash-db`, tables `transactions`,
`recurrenceRules`, `recurrenceInstances`, `meta`; versioned with `this.version(n)` upgrades). Concretely:
- UI components (all `"use client"`) call `lib/services/local-transactions-gateway.ts` and
  `lib/services/local-dashboard-summary.ts` directly, wrapped in TanStack Query (`components/providers/query-provider.tsx`).
  There are no server route handlers: IndexedDB is unavailable server-side, so keep data access client-side.
- Records are partitioned by `ownerScope` (`lib/storage/scoped-db.ts`, localStorage key `wise-cash-owner-scope`,
  default `"anonymous"`); every Dexie index is prefixed with `ownerScope`, and service functions default their
  `ownerScope` param to `getActiveOwnerScope()`.
- `assertLocalStorageAvailable()` / `StorageUnavailableError` (`lib/storage/local-storage-health.ts`) guard access.

Layering: `lib/validation` (zod schemas) -> `lib/repositories` (Dexie queries; contracts in
`local-finance-contracts.ts`) -> `lib/services` (recurrence, CSV, dashboard summaries, series windows) ->
components.

### Domain conventions that are easy to get wrong

- **Civil dates, no timezones.** Dates are `YYYY-MM-DD` strings and month references (`monthRef`) are
  `YYYY-MM` strings. Always go through `lib/formatting/civil-date.ts` (`toLocalCivilDate`,
  `toLocalCivilDateString`, `toLocalCivilMonthRef`, `normalizeCivilDateString`) instead of
  `new Date("YYYY-MM-DD")` / `toISOString()`, which shift the day in non-UTC zones. `monthRef` strings are
  compared lexicographically (see `lib/services/dashboard-series-window.ts`).
- **Money**: `amount` is a positive JS number in BRL reais (`z.number().positive()` in
  `lib/validation/transaction-schema.ts`), not integer cents. The input
  mask (`lib/formatting/brl-currency-mask.ts`) works on digit strings / cents and formats with `Intl` pt-BR/BRL.
  Transaction type is `"income" | "expense"`; soft delete via `status: "deleted"`.
- **Recurrences**: rules (`dayOfMonth`, `limited`/`unlimited`, `automatic`/`manual`, `maxCycles`,
  `lastProcessedMonthRef`, `projectionUntilMonthRef`) generate `recurrenceInstances` (`pending` /
  `confirmed` / `canceled`) per `monthRef`; `reconcileRecurrence` in `lib/services/recurrence-service.ts`
  materializes them, and confirming an instance creates a transaction with `source: "recurrence_generated"`.
  After recurrence mutations call `reconcileAfterRecurrenceMutation` (`local-dashboard-summary.ts`).
  `dayOfMonth` > days in month falls back to the last day of the month. The first cycle is the month after
  `startDate`'s month (intentional).
- **CSV import/export** (`lib/services/csv-*.ts`, `lib/formatting/csv-normalization.ts`,
  `lib/validation/csv-schema.ts`, UI in `components/data/`): import produces a preview with per-line errors and
  `pendingCategoryRows` that the user maps via the category modal before `bulkCreateFromCsv`.
- **Language**: UI is Brazilian Portuguese (`<html lang="pt-BR">`). User-facing strings live in
  `lib/i18n/ui-text.ts` / `lib/i18n/pt-BR.ts`; category names are normalized/corrected in
  `lib/ui/category-normalization.ts` and `category-label-corrections.ts`. Spec/plan documents are mostly
  in Portuguese too; this file is English.

## Spec-driven workflow (GitHub spec-kit)

Features are numbered and branched (`NNN-short-name`, e.g. `026-ui-consistency`), with artifacts in
`specs/NNN-name/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `tasks.md`,
`checklists/`) and manual validation notes in `manual-validation/<name>/`. Templates are in
`.specify/templates/`, helper scripts in `.specify/scripts/powershell/` (e.g. `create-new-feature.ps1`),
and the `/speckit.*` agents/prompts (constitution, specify, clarify, plan, tasks, analyze, checklist,
implement, taskstoissues) in `.github/agents/` and `.github/prompts/`.
`.github/agents/copilot-instructions.md` is an auto-generated per-feature tech list (do not hand-edit).

Constitution highlights (`.specify/memory/constitution.md`): readable code over clever code, smallest
solution that delivers value, personal-use scope, small reversible refactors, usage docs kept with each
feature, and mandatory Vitest tests for `lib/` logic (UI stays manually validated). `docs/ambience/` holds the stack inventory and operational baseline
(npm for JS; uv for any Python).
