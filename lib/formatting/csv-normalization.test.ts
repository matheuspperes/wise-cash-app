import { describe, expect, it } from "vitest";

import { escapeCsvValue, neutralizeCsvFormula, normalizeCsvToTransactionInput, restoreCsvFormula } from "./csv-normalization";

const baseRow = {
  Nome: "Mercado",
  Tipo: "Despesa",
  Categoria: "Alimentacao",
  Valor: "129.90",
  Data: "2026-03-10",
};

describe("escapeCsvValue", () => {
  it("wraps in quotes and doubles inner quotes", () => {
    expect(escapeCsvValue('ele disse "oi"')).toBe('"ele disse ""oi"""');
  });

  it("maps null/undefined to empty quoted string", () => {
    expect(escapeCsvValue(null)).toBe('""');
    expect(escapeCsvValue(undefined)).toBe('""');
  });

  it("stringifies numbers", () => {
    expect(escapeCsvValue(12.5)).toBe('"12.5"');
  });
});

describe("normalizeCsvToTransactionInput", () => {
  it("maps Despesa/Receita", () => {
    expect(normalizeCsvToTransactionInput(baseRow)?.type).toBe("expense");
    expect(normalizeCsvToTransactionInput({ ...baseRow, Tipo: "receita" })?.type).toBe("income");
  });

  it("returns null for unknown Tipo or invalid Valor", () => {
    expect(normalizeCsvToTransactionInput({ ...baseRow, Tipo: "Outro" })).toBeNull();
    expect(normalizeCsvToTransactionInput({ ...baseRow, Valor: "abc" })).toBeNull();
    expect(normalizeCsvToTransactionInput({ ...baseRow, Valor: "0" })).toBeNull();
    expect(normalizeCsvToTransactionInput({ ...baseRow, Valor: "-5" })).toBeNull();
  });

  it("parses dot-decimal amount; comma decimal is rejected", () => {
    expect(normalizeCsvToTransactionInput(baseRow)?.amount).toBe(129.9);
    expect(normalizeCsvToTransactionInput({ ...baseRow, Valor: "129,90" })).toBeNull();
  });

  it("treats notes as optional", () => {
    expect(normalizeCsvToTransactionInput(baseRow)?.notes).toBeUndefined();
    expect(normalizeCsvToTransactionInput({ ...baseRow, Observacoes: " nota " })?.notes).toBe("nota");
  });

  it("disables recurrence by default and for Nao/Não", () => {
    expect(normalizeCsvToTransactionInput(baseRow)?.recurrence).toEqual({ enabled: false });
    expect(normalizeCsvToTransactionInput({ ...baseRow, "Recorrencia Ativa": "Não" })?.recurrence).toEqual({ enabled: false });
    expect(normalizeCsvToTransactionInput({ ...baseRow, "Recorrencia Ativa": "Nao" })?.recurrence).toEqual({ enabled: false });
  });

  it("maps limited recurrence", () => {
    const r = normalizeCsvToTransactionInput({
      ...baseRow,
      "Recorrencia Ativa": "Sim",
      "Dia da Recorrencia": "15",
      "Tipo da Recorrencia": "Limitada",
      "Quantidade de Meses": "6",
    })?.recurrence;
    expect(r).toMatchObject({ enabled: true, dayOfMonth: 15, recurrenceType: "limited", maxCycles: 6 });
  });

  it.each([
    ["Automatica", "automatic"],
    ["Automática", "automatic"],
    ["Manual", "manual"],
  ])("maps unlimited mode %s", (input, expected) => {
    const r = normalizeCsvToTransactionInput({
      ...baseRow,
      "Recorrencia Ativa": "Sim",
      "Dia da Recorrencia": "5",
      "Tipo da Recorrencia": "Ilimitada",
      "Modo da Recorrencia": input,
    })?.recurrence;
    expect(r).toMatchObject({ enabled: true, recurrenceType: "unlimited", unlimitedMode: expected });
  });
});

describe("CSV formula injection", () => {
  it("prefixes a quote on formula triggers", () => {
    expect(neutralizeCsvFormula("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(neutralizeCsvFormula("+1")).toBe("'+1");
    expect(neutralizeCsvFormula("-50 mercado")).toBe("'-50 mercado");
    expect(neutralizeCsvFormula("@x")).toBe("'@x");
    expect(neutralizeCsvFormula("\tX")).toBe("'\tX");
    expect(neutralizeCsvFormula("\rX")).toBe("'\rX");
  });

  it("leaves plain text unchanged", () => {
    expect(neutralizeCsvFormula("Mercado")).toBe("Mercado");
    expect(neutralizeCsvFormula("")).toBe("");
    expect(neutralizeCsvFormula("a=b")).toBe("a=b");
  });

  it("round-trips export -> import for Nome, Categoria and Observacoes", () => {
    for (const original of ["=SUM(A1)", "-50 mercado", "@x", "+1"]) {
      const exported = neutralizeCsvFormula(original);
      const input = normalizeCsvToTransactionInput({
        ...baseRow,
        Nome: exported,
        Categoria: exported,
        Observacoes: exported,
      });
      expect(input?.name).toBe(original);
      expect(input?.categoryId).toBe(original);
      expect(input?.notes).toBe(original);
    }
  });

  it("keeps an apostrophe not followed by a trigger char", () => {
    const input = normalizeCsvToTransactionInput({ ...baseRow, Nome: "'abc", Categoria: "'abc", Observacoes: "'abc" });
    expect(input?.name).toBe("'abc");
    expect(input?.categoryId).toBe("'abc");
    expect(input?.notes).toBe("'abc");
  });
});

describe("neutralizeCsvFormula round-trip ambiguity", () => {
  it("prefixes values that start with an apostrophe followed by a trigger", () => {
    expect(neutralizeCsvFormula("'=nota")).toBe("''=nota");
    expect(neutralizeCsvFormula("''=x")).toBe("'''=x");
    expect(neutralizeCsvFormula("'abc")).toBe("'abc");
  });

  it("round-trips exactly through export and import", () => {
    for (const original of ["'=nota", "''=x", "=a", "'abc", "'", "plain text", "'-x", "'@y"]) {
      const exported = neutralizeCsvFormula(original);
      expect(restoreCsvFormula(exported)).toBe(original);
      const input = normalizeCsvToTransactionInput({
        ...baseRow,
        Nome: exported,
        Categoria: exported,
        Observacoes: exported,
      });
      expect(input?.name).toBe(original);
      expect(input?.categoryId).toBe(original);
      expect(input?.notes).toBe(original);
    }
  });
});
