import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it } from "vitest";

import { CSV_TEMPLATE_HEADERS } from "@/lib/validation/csv-schema";
import { neutralizeCsvFormula } from "@/lib/formatting/csv-normalization";
import { createLocalTransaction } from "@/lib/services/local-transactions-gateway";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";
import { confirmCsvImport, parseCsvTemplate } from "./csv-import-service";

beforeAll(() => {
  // Emulate a browser: services guard on window + localStorage.
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  };
  g.window = globalThis;
});

function csvLine(values: string[]) {
  return values.map((v) => `"${v.replace(/"/g, '""')}"`).join(",");
}

describe("parseCsvTemplate formula-prefixed categories", () => {
  it("recognizes an exported category such as -Ajustes after restoring the prefix", async () => {
    setActiveOwnerScope("csv-import-test-scope-1");
    await createLocalTransaction({
      name: "Ajuste antigo",
      type: "expense",
      categoryId: "-Ajustes",
      amount: 10,
      transactionDate: "2026-01-05",
      recurrence: { enabled: false },
    });

    const line = csvLine([
      neutralizeCsvFormula("=Compra"),
      "Despesa",
      neutralizeCsvFormula("-Ajustes"),
      "25.50",
      "2026-02-10",
      neutralizeCsvFormula("'=nota"),
      "Nao", "", "", "", "",
    ]);
    const preview = await parseCsvTemplate(`${CSV_TEMPLATE_HEADERS.join(",")}\n${line}\n`);

    expect(preview.pendingCategoryRows).toHaveLength(0);
    expect(preview.errors).toEqual([]);
    expect(preview.validRows).toHaveLength(1);
    expect(preview.validRows[0].input.name).toBe("=Compra");
    expect(preview.validRows[0].input.categoryId).toBe("-Ajustes");
    expect(preview.validRows[0].input.notes).toBe("'=nota");
  });

  it("reports unknown formula-prefixed categories without the apostrophe", async () => {
    setActiveOwnerScope("csv-import-test-scope-2");
    const line = csvLine(["X", "Despesa", neutralizeCsvFormula("=Desconhecida"), "1.00", "2026-02-10", "", "Nao", "", "", "", ""]);
    const preview = await parseCsvTemplate(`${CSV_TEMPLATE_HEADERS.join(",")}\n${line}\n`);
    expect(preview.pendingCategoryRows).toHaveLength(1);
    expect(preview.pendingCategoryRows[0].rawCategory).toBe("=Desconhecida");
  });
});

function csvOf(lines: string[][]) {
  return `${CSV_TEMPLATE_HEADERS.join(",")}\n${lines.map(csvLine).join("\n")}\n`;
}

const row = (name: string, category: string, amount = "10.00", date = "2026-03-10") =>
  [name, "Despesa", category, amount, date, "", "Nao", "", "", "", ""];

describe("duplicate detection", () => {
  it("flags the second identical line in the same file and imports once", async () => {
    setActiveOwnerScope("csv-dup-same-file");
    const text = csvOf([row("Padaria", "Mercado"), row("Padaria", "Mercado")]);
    const preview = await parseCsvTemplate(text);
    expect(preview.validRows).toHaveLength(1);
    expect(preview.errors).toHaveLength(1);
    expect(preview.errors[0]).toMatchObject({ lineNumber: 3, field: "duplicate" });

    // confirm also dedups even if the preview is handed both rows
    const both = { ...preview, validRows: [preview.validRows[0], { ...preview.validRows[0], lineNumber: 3 }] };
    const result = await confirmCsvImport(both);
    expect(result.created).toBe(1);
    expect(result.duplicateSkipped).toBe(1);
    expect(result.skippedReasons[0].lineNumber).toBe(3);
  });

  it("treats category differing only by accent/case as duplicate of an existing transaction", async () => {
    setActiveOwnerScope("csv-dup-accent");
    await createLocalTransaction({
      name: "Farmacia",
      type: "expense",
      categoryId: "Saúde",
      amount: 10,
      transactionDate: "2026-03-10",
      recurrence: { enabled: false },
    });
    const preview = await parseCsvTemplate(csvOf([row("farmácia", "saude")]));
    expect(preview.errors.filter((e) => e.field === "duplicate")).toHaveLength(1);
    expect(preview.validRows).toHaveLength(0);
  });

  it("preview and confirm agree on duplicates", async () => {
    setActiveOwnerScope("csv-dup-agree");
    await createLocalTransaction({
      name: "Cinema",
      type: "expense",
      categoryId: "Lazer",
      amount: 10,
      transactionDate: "2026-03-10",
      recurrence: { enabled: false },
    });
    const text = csvOf([row("Cinema", "lazer"), row("Novo", "Lazer", "12.00")]);
    const preview = await parseCsvTemplate(text);
    expect(preview.validRows.map((r) => r.input.name)).toEqual(["Novo"]);

    // Force the duplicate through confirm: it must also be skipped.
    const forced = await parseCsvTemplate(csvOf([row("Novo", "Lazer", "12.00")]));
    const dupInput = { lineNumber: 9, input: { ...forced.validRows[0].input, name: "CINEMA", amount: 10, categoryId: "Lazer" } };
    const result = await confirmCsvImport({ ...forced, validRows: [...forced.validRows, dupInput] });
    expect(result.created).toBe(1);
    expect(result.duplicateSkipped).toBe(1);
  });
});
