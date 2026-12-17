import { describe, expect, it } from "vitest";

import { transactionSchema } from "./transaction-schema";

const base = {
  name: "Mercado",
  type: "expense" as const,
  categoryId: "cat-1",
  amount: 10,
  transactionDate: "2026-03-10",
};

describe("transactionSchema transactionDate", () => {
  it("accepts a real civil date", () => {
    expect(transactionSchema.safeParse(base).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, transactionDate: "2024-02-29" }).success).toBe(true);
  });

  it("rejects impossible or malformed dates", () => {
    for (const transactionDate of ["2026-02-30", "2026-13-45", "2026-02-29", "", "2026-1-1"]) {
      expect(transactionSchema.safeParse({ ...base, transactionDate }).success).toBe(false);
    }
  });
});
