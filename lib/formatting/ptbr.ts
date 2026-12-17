import { isValidDate, toLocalCivilDate } from "@/lib/formatting/civil-date";

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatDateBR(date: string | Date): string {
  const parsed = typeof date === "string" ? toLocalCivilDate(date) : date;
  if (!isValidDate(parsed)) {
    return typeof date === "string" ? date.trim() : "";
  }
  return new Intl.DateTimeFormat("pt-BR").format(parsed);
}

export function formatMonthLabel(date: string | Date): string {
  const parsed = typeof date === "string" ? toLocalCivilDate(date) : date;
  if (!isValidDate(parsed)) {
    return typeof date === "string" ? date.trim() : "";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "numeric",
  }).format(parsed);
}

const PT_BR_MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

export function formatMonthYearLabel(value: string): string {
  const raw = value.trim();
  const match = raw.match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return value;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || month < 1 || month > 12) {
    return value;
  }

  return `${PT_BR_MONTHS[month - 1]}/${year}`;
}

export function formatMonthRefLabel(monthRef: string): string {
  return formatMonthYearLabel(monthRef);
}
