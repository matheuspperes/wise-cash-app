import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it } from "vitest";

import { CSV_TEMPLATE_HEADERS } from "@/lib/validation/csv-schema";
import { neutralizeCsvFormula } from "@/lib/formatting/csv-normalization";
import { createLocalTransaction } from "@/lib/services/local-transactions-gateway";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";
import { parseCsvTemplate } from "./csv-import-service";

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
