"use client";

import { TRANSACTIONS_MUTATED_EVENT } from "@/lib/ui/events";
import { parseCsvText } from "@/lib/services/csv-parser";
import { CSV_TEMPLATE_HEADERS, csvTemplateRowSchema, CsvTemplateRow } from "@/lib/validation/csv-schema";
import { normalizeCsvToTransactionInput, restoreCsvFormula } from "@/lib/formatting/csv-normalization";
import { transactionSchema, TransactionInput } from "@/lib/validation/transaction-schema";
import { bulkCreateFromCsv, listLocalTransactions } from "@/lib/services/local-transactions-gateway";
import { getCategoryPresetsByType } from "@/lib/ui/transaction-category-presets";
import { normalizeTextForSearch } from "@/lib/repositories/text-normalization";
import { correctCategoryLabel } from "@/lib/ui/category-label-corrections";

type CsvImportError = { lineNumber: number; field: string; message: string; value?: string };

export type CsvImportPreview = {
  totalLines: number;
  validLines: number;
  invalidLines: number;
  errors: CsvImportError[];
  validRows: { lineNumber: number; input: TransactionInput }[];
  pendingCategoryRows: { lineNumber: number; input: TransactionInput; rawCategory: string }[];
  knownCategories: string[];
};

const MODEL_HEADERS = CSV_TEMPLATE_HEADERS;

const FORMULA_TEXT_FIELDS = new Set(['Nome', 'Categoria', 'Observacoes']);

function displayRawValue(field: string, value: string | undefined) {
  return value !== undefined && FORMULA_TEXT_FIELDS.has(field) ? restoreCsvFormula(value.trim()) : value;
}

// Single duplicate-key builder used by preview and confirm, for existing transactions and new rows.
// Name and category are compared accent/case-insensitively (normalizeTextForSearch); the category is
// first passed through correctCategoryLabel so stored and imported labels are comparable.
export function buildDuplicateKey(parts: { name: string; type: string; amount: number; transactionDate: string; category: string }) {
  const name = normalizeTextForSearch(parts.name);
  const category = normalizeTextForSearch(correctCategoryLabel(parts.category));
  return `${name}|${parts.type}|${parts.amount.toFixed(2)}|${parts.transactionDate}|${category}`;
}

function buildExistingKeySet(items: Awaited<ReturnType<typeof listLocalTransactions>>["items"]) {
  const keys = new Set<string>();
  for (const tx of items ?? []) {
    keys.add(buildDuplicateKey({ name: tx.name, type: tx.type, amount: tx.amount, transactionDate: tx.transactionDate, category: tx.categoryName || tx.categoryId || "" }));
  }
  return keys;
}

export async function parseCsvTemplate(text: string): Promise<CsvImportPreview> {
  const { headers, rows } = parseCsvText(text);

  // Verify header equality (order and exact text)
  const headerMismatch = headers.length !== MODEL_HEADERS.length || headers.some((h, i) => h !== MODEL_HEADERS[i]);
  if (headerMismatch) {
    throw new Error(`CSV header inválido. Esperado: ${MODEL_HEADERS.join(', ')}`);
  }

  const errors: CsvImportError[] = [];
  const validRows: { lineNumber: number; input: TransactionInput }[] = [];
  const pendingCategoryRows: { lineNumber: number; input: TransactionInput; rawCategory: string }[] = [];

  const knownCategories = new Map<string, string>();
  const presets = [...getCategoryPresetsByType("expense"), ...getCategoryPresetsByType("income")];
  for (const preset of presets) {
    const label = correctCategoryLabel(preset);
    const key = normalizeTextForSearch(label);
    if (key && !knownCategories.has(key)) {
      knownCategories.set(key, label);
    }
  }

  const existing = await listLocalTransactions({});
  const existingItems = existing.items ?? [];
  for (const tx of existingItems) {
    const categoryLabel = correctCategoryLabel(tx.categoryName || tx.categoryId || "");
    const categoryKey = normalizeTextForSearch(categoryLabel);
    if (categoryKey && !knownCategories.has(categoryKey)) {
      knownCategories.set(categoryKey, categoryLabel);
    }
  }
  const seenKeys = buildExistingKeySet(existingItems);

  rows.forEach((rowValues, idx) => {
    const lineNumber = idx + 2; // account for header row
    // Map values to object by header
    const rowObj: Record<string, string> = {};
    MODEL_HEADERS.forEach((h, i) => {
      rowObj[h] = rowValues[i] ?? '';
    });

    // Validate raw row using csv schema
    const result = csvTemplateRowSchema.safeParse(rowObj as CsvTemplateRow);
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push({ lineNumber, field: issue.path[0] as string || 'row', message: issue.message, value: displayRawValue(issue.path[0] as string, rowObj[issue.path[0] as string]) });
      }
      return;
    }

    // Normalize to TransactionInput
    const input = normalizeCsvToTransactionInput(rowObj);
    if (!input) {
      errors.push({ lineNumber, field: 'row', message: 'Falha na normalizacao da linha', value: JSON.stringify(rowObj) });
      return;
    }

    // Single source of truth: category already restored (formula prefix removed) by normalization.
    const rawCategory = input.categoryId;
    if (!rawCategory) {
      errors.push({ lineNumber, field: 'Categoria', message: 'Categoria obrigatoria.', value: rawCategory });
      return;
    }

    const categoryKey = normalizeTextForSearch(rawCategory);
    if (categoryKey && !knownCategories.has(categoryKey)) {
      pendingCategoryRows.push({ lineNumber, input, rawCategory });
      errors.push({ lineNumber, field: 'Categoria', message: 'Categoria nao reconhecida; mapeie para continuar.', value: rawCategory });
      return;
    }

    // Validate TransactionInput against transactionSchema
    const txCheck = transactionSchema.safeParse(input);
    if (!txCheck.success) {
      for (const issue of txCheck.error.issues) {
        const key = String(issue.path[0]);
        const value = key && Object.prototype.hasOwnProperty.call(input, key)
          ? (input as Record<string, unknown>)[key]
          : undefined;
        errors.push({ lineNumber, field: String(issue.path.join('.')) || 'row', message: issue.message, value: value as string | undefined });
      }
      return;
    }

    // Duplicate detection
    const key = buildDuplicateKey({ name: input.name, type: input.type, amount: input.amount, transactionDate: input.transactionDate, category: input.categoryId });
    if (seenKeys.has(key)) {
      errors.push({ lineNumber, field: 'duplicate', message: 'Linha duplicada: transacao ja existe ou repetida no arquivo', value: `${input.name}` });
      return;
    }
    seenKeys.add(key);

    validRows.push({ lineNumber, input });
  });

  const invalidLineSet = new Set(errors.map((err) => err.lineNumber));

  return {
    totalLines: rows.length,
    validLines: validRows.length,
    invalidLines: invalidLineSet.size,
    errors,
    validRows,
    pendingCategoryRows,
    knownCategories: Array.from(knownCategories.values()).sort((a, b) => a.localeCompare(b, "pt-BR")),
  };
}

export type CsvImportSkip = { lineNumber?: number; reason: string };

export async function confirmCsvImport(preview: CsvImportPreview) {
  const skippedReasons: CsvImportSkip[] = [];
  const existing = await listLocalTransactions({});
  const seenKeys = buildExistingKeySet(existing.items);

  const toCreate: { lineNumber: number; input: TransactionInput }[] = [];
  for (const row of preview.validRows) {
    const { input } = row;
    const key = buildDuplicateKey({ name: input.name, type: input.type, amount: input.amount, transactionDate: input.transactionDate, category: input.categoryId });
    if (seenKeys.has(key)) {
      skippedReasons.push({ lineNumber: row.lineNumber, reason: "Duplicada: transacao igual ja existe ou aparece antes no arquivo." });
      continue;
    }
    seenKeys.add(key);
    toCreate.push(row);
  }
  const duplicateSkipped = skippedReasons.length;

  const result = await bulkCreateFromCsv(toCreate);
  skippedReasons.push(...result.skippedReasons);

  // notify app of mutation
  try {
    window.dispatchEvent(new Event(TRANSACTIONS_MUTATED_EVENT));
  } catch {
    // ignore in non-browser contexts
  }

  return { created: result.created, skipped: skippedReasons.length, duplicateSkipped, skippedReasons };
}
