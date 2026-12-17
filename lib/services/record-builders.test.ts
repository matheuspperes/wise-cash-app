import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it } from "vitest";

import { buildTransactionRecord } from "@/lib/repositories/transaction-repository";
import { getDexieDb } from "@/lib/storage/dexie-db";
import { setActiveOwnerScope } from "@/lib/storage/scoped-db";
import { buildRecurrenceRuleRecord } from "@/lib/services/recurrence-service";
import {
  buildRecordsFromInput,
  buildRecurrenceRuleInputFromTransactionInput,
  buildTransactionRecordFromInput,
  createTransactionFromInput,
} from "@/lib/services/transaction-service";
import { bulkCreateFromCsv } from "@/lib/services/local-transactions-gateway";
import { correctCategoryLabel } from "@/lib/ui/category-label-corrections";
import { normalizeTextForSearch } from "@/lib/repositories/text-normalization";
import type { TransactionInput } from "@/lib/validation/transaction-schema";

beforeAll(() => {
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

const NOW = "2026-03-10T12:00:00.000Z";

describe("buildTransactionRecord", () => {
  it("fills corrected category, civil date and normalized fields", () => {
    const record = buildTransactionRecord({
      id: "t1",
      ownerScope: "s",
      name: "Pão Açúcar",
      type: "expense",
      categoryId: "Mercado",
      categoryName: "Mercado",
      amount: 12.5,
      transactionDate: " 2026-02-03 ",
      recurrenceRuleId: null,
      notes: "Nota Ç",
      source: "manual",
      status: "active",
      createdAt: NOW,
      updatedAt: NOW,
    });

    const category = correctCategoryLabel("Mercado");
    expect(record).toEqual({
      id: "t1",
      ownerScope: "s",
      name: "Pão Açúcar",
      type: "expense",
      categoryId: "Mercado",
      categoryName: category,
      amount: 12.5,
      transactionDate: "2026-02-03",
      recurrenceRuleId: null,
      notes: "Nota Ç",
      source: "manual",
      status: "active",
      createdAt: NOW,
      updatedAt: NOW,
      nameNormalized: normalizeTextForSearch("Pão Açúcar"),
      categoryNameNormalized: normalizeTextForSearch(category),
      notesNormalized: normalizeTextForSearch("Nota Ç"),
    });
  });
});

describe("buildRecurrenceRuleRecord", () => {
  const template = { name: "Aluguel", type: "expense" as const, categoryId: "Casa", categoryName: "Casa", amount: 900, notes: "n", startDate: "2026-01-05" };

  it("maps limited rules", () => {
    expect(buildRecurrenceRuleRecord({ dayOfMonth: 5, recurrenceType: "limited", unlimitedMode: "manual", maxCycles: 4, template }, "s", NOW, "r1")).toEqual({
      id: "r1",
      ownerScope: "s",
      dayOfMonth: 5,
      recurrenceType: "limited",
      unlimitedMode: null,
      maxCycles: 4,
      generatedCycles: 0,
      lastProcessedMonthRef: null,
      projectionUntilMonthRef: null,
      templateName: "Aluguel",
      templateType: "expense",
      templateCategoryId: "Casa",
      templateCategoryName: "Casa",
      templateAmount: 900,
      templateNotes: "n",
      startDate: "2026-01-05",
      isActive: true,
      createdAt: NOW,
      updatedAt: NOW,
    });
  });

  it("defaults limited maxCycles to 1 and unlimited mode to automatic", () => {
    const limited = buildRecurrenceRuleRecord({ dayOfMonth: 5, recurrenceType: "limited", template }, "s", NOW);
    expect(limited.maxCycles).toBe(1);
    const unlimited = buildRecurrenceRuleRecord({ dayOfMonth: 5, recurrenceType: "unlimited", maxCycles: 9, template }, "s", NOW);
    expect(unlimited.unlimitedMode).toBe("automatic");
    expect(unlimited.maxCycles).toBeNull();
  });
});

describe("buildRecordsFromInput", () => {
  const input: TransactionInput = {
    name: "Aluguel",
    type: "expense",
    categoryId: "Casa",
    amount: 900,
    transactionDate: "2026-01-05",
    notes: "x",
    recurrence: { enabled: true, dayOfMonth: 5, recurrenceType: "limited", maxCycles: 3 },
  };

  it("links the transaction to the rule and shares timestamps", () => {
    const { rule, transaction } = buildRecordsFromInput(input, "s", NOW);
    expect(rule).not.toBeNull();
    expect(transaction.recurrenceRuleId).toBe(rule!.id);
    expect(rule!.templateCategoryName).toBe(transaction.categoryName);
    expect(rule!.createdAt).toBe(NOW);
    expect(transaction.source).toBe("manual");
    expect(transaction.status).toBe("active");
  });

  it("builds no rule when recurrence is disabled", () => {
    const off = { ...input, recurrence: { enabled: false } };
    expect(buildRecurrenceRuleInputFromTransactionInput(off)).toBeNull();
    const { rule, transaction } = buildRecordsFromInput(off, "s", NOW);
    expect(rule).toBeNull();
    expect(transaction.recurrenceRuleId).toBeNull();
    expect(buildTransactionRecordFromInput(off, "s", null, NOW, "fixed").id).toBe("fixed");
  });
});

describe("single create vs bulk CSV", () => {
  const strip = <T extends { id: string; createdAt: string; updatedAt: string }>(r: T) => {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = r;
    void _id; void _c; void _u;
    return rest;
  };

  it("produce equal records except id/timestamps (with recurrence)", async () => {
    const input: TransactionInput = {
      name: "Academia",
      type: "expense",
      categoryId: "Saude",
      amount: 99.9,
      transactionDate: "2026-01-05",
      notes: "mensal",
      recurrence: { enabled: true, dayOfMonth: 5, recurrenceType: "limited", maxCycles: 2 },
    };

    setActiveOwnerScope("builders-single");
    const single = await createTransactionFromInput(input, "builders-single");
    setActiveOwnerScope("builders-bulk");
    await bulkCreateFromCsv([{ input }]);

    const db = getDexieDb();
    const bulkTx = (await db.transactions.where("ownerScope").equals("builders-bulk").toArray()).find((t) => t.source === "manual")!;
    const singleRule = (await db.recurrenceRules.where("ownerScope").equals("builders-single").toArray())[0];
    const bulkRule = (await db.recurrenceRules.where("ownerScope").equals("builders-bulk").toArray())[0];

    const norm = (r: Record<string, unknown>) => {
      const { ownerScope: _o, recurrenceRuleId: _r, ...rest } = r;
      void _o; void _r;
      return rest;
    };

    expect(norm(strip(bulkTx))).toEqual(norm(strip(single)));
    expect(single.recurrenceRuleId).toBe(singleRule.id);
    expect(bulkTx.recurrenceRuleId).toBe(bulkRule.id);
    // Reconcile may already have advanced progress fields; compare the static mapping.
    const { generatedCycles: _g1, lastProcessedMonthRef: _l1, projectionUntilMonthRef: _p1, isActive: _a1, ...sr } = strip(singleRule);
    const { generatedCycles: _g2, lastProcessedMonthRef: _l2, projectionUntilMonthRef: _p2, isActive: _a2, ...br } = strip(bulkRule);
    void [_g1, _l1, _p1, _a1, _g2, _l2, _p2, _a2];
    expect(norm(br)).toEqual(norm(sr));
  });
});
