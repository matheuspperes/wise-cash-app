import { describe, expect, it } from "vitest";

import { CSV_TEMPLATE_HEADERS, csvTemplateRowSchema } from "./csv-schema";

const validRow = {
  Nome: "Aluguel",
  Tipo: "Despesa",
  Categoria: "Moradia",
  Valor: "1500.00",
  Data: "2026-03-05",
};

describe("CSV_TEMPLATE_HEADERS", () => {
  it("has 11 columns", () => {
    expect(CSV_TEMPLATE_HEADERS).toHaveLength(11);
  });
});

describe("csvTemplateRowSchema", () => {
  it("accepts a valid row", () => {
    expect(csvTemplateRowSchema.safeParse(validRow).success).toBe(true);
  });

  it("rejects comma-decimal Valor", () => {
    expect(csvTemplateRowSchema.safeParse({ ...validRow, Valor: "10,50" }).success).toBe(false);
  });

  it("rejects a Data that is not YYYY-MM-DD", () => {
    expect(csvTemplateRowSchema.safeParse({ ...validRow, Data: "05/03/2026" }).success).toBe(false);
  });

  it("requires recurrence fields when Recorrencia Ativa is Sim", () => {
    const bad = csvTemplateRowSchema.safeParse({ ...validRow, "Recorrencia Ativa": "Sim" });
    expect(bad.success).toBe(false);
    const ok = csvTemplateRowSchema.safeParse({
      ...validRow,
      "Recorrencia Ativa": "Sim",
      "Dia da Recorrencia": "31",
      "Tipo da Recorrencia": "Limitada",
      "Quantidade de Meses": "3",
    });
    expect(ok.success).toBe(true);
  });
});

describe("csvTemplateRowSchema impossible dates", () => {
  it("rejects 2026-13-45 and 2026-02-30 in Data", () => {
    for (const Data of ["2026-13-45", "2026-02-30"]) {
      const result = csvTemplateRowSchema.safeParse({ ...validRow, Data });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues.some((i) => i.path[0] === "Data")).toBe(true);
    }
  });
});
