import { TransactionInput } from "@/lib/validation/transaction-schema";

export function escapeCsvValue(value: string | number | null | undefined) {
  const str = value === null || value === undefined ? "" : String(value);
  return `"${str.replace(/"/g, "\"\"")}"`;
}

const FORMULA_TRIGGER = /^[=+\-@\t\r]/;
// Any run of quotes followed by a trigger would be ambiguous on restore, so it is prefixed too.
const QUOTED_FORMULA_TRIGGER = /^'+[=+\-@\t\r]/;

// Prefix a single quote so spreadsheets treat text cells starting with a formula trigger as text.
export function neutralizeCsvFormula(value: string) {
  return FORMULA_TRIGGER.test(value) || QUOTED_FORMULA_TRIGGER.test(value) ? `'${value}` : value;
}

// Inverse of neutralizeCsvFormula: strips one leading quote only when followed by a trigger char.
export function restoreCsvFormula(value: string) {
  return value.startsWith("'") && (FORMULA_TRIGGER.test(value.slice(1)) || QUOTED_FORMULA_TRIGGER.test(value.slice(1)))
    ? value.slice(1)
    : value;
}

export function normalizeText(value: string | undefined) {
  return (value || '').trim();
}

function mapTipo(value: string) {
  const v = normalizeText(value).toLowerCase();
  if (v === 'receita') return 'income';
  if (v === 'despesa') return 'expense';
  return null;
}

function mapRecorrenciaAtiva(value: string) {
  const v = normalizeText(value).toLowerCase();
  if (v === 'sim') return true;
  if (v === 'nao' || v === 'não') return false;
  return null;
}

function mapTipoRecorrencia(value: string) {
  const v = normalizeText(value).toLowerCase();
  if (v === 'limitada') return 'limited';
  if (v === 'ilimitada') return 'unlimited';
  return null;
}

function mapModoRecorrencia(value: string) {
  const v = normalizeText(value).toLowerCase();
  if (v === 'automatica' || v === 'automática') return 'automatic';
  if (v === 'manual') return 'manual';
  return null;
}

function parseValorToNumber(value: string) {
  const v = normalizeText(value);
  // Accept only dot decimal
  const num = Number(v);
  if (!Number.isFinite(num)) return null;
  if (num <= 0) return null;
  return num;
}

export function normalizeCsvToTransactionInput(row: Record<string, string>): TransactionInput | null {
  const tipo = mapTipo(row['Tipo']);
  if (!tipo) return null;

  const amount = parseValorToNumber(row['Valor']);
  if (amount === null) return null;

  const date = normalizeText(row['Data']);

  const recurrenceActive = mapRecorrenciaAtiva(row['Recorrencia Ativa'] || 'Nao') ?? false;

  const recurrence: TransactionInput['recurrence'] = recurrenceActive
    ? {
        enabled: true,
        dayOfMonth: row['Dia da Recorrencia'] ? Number(row['Dia da Recorrencia']) : undefined,
        recurrenceType: row['Tipo da Recorrencia'] ? mapTipoRecorrencia(row['Tipo da Recorrencia']) ?? undefined : undefined,
        maxCycles: row['Quantidade de Meses'] ? Number(row['Quantidade de Meses']) : undefined,
        unlimitedMode: row['Modo da Recorrencia'] ? mapModoRecorrencia(row['Modo da Recorrencia']) ?? undefined : undefined,
      }
    : { enabled: false };

  const notes = restoreCsvFormula(normalizeText(row['Observacoes']));

  const input: TransactionInput = {
    name: restoreCsvFormula(normalizeText(row['Nome'])),
    type: tipo as 'income' | 'expense',
    categoryId: restoreCsvFormula(normalizeText(row['Categoria'])),
    amount: amount,
    transactionDate: date,
    notes: notes ? notes : undefined,
    recurrence,
  };

  return input;
}
