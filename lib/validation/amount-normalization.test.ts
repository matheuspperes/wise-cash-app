import { describe, it, expect } from "vitest";
import { normalizeAmount } from "@/lib/validation/amount-normalization";

describe("normalizeAmount", () => {
  it("keeps values that already have 2 decimals", () => {
    expect(normalizeAmount(10)).toBe(10);
    expect(normalizeAmount(12.34)).toBe(12.34);
    expect(normalizeAmount(0.01)).toBe(0.01);
  });

  it("rounds to 2 decimals", () => {
    expect(normalizeAmount(1.234)).toBe(1.23);
    expect(normalizeAmount(1.236)).toBe(1.24);
    expect(normalizeAmount(1.005)).toBe(1.01);
    expect(normalizeAmount(2.675)).toBe(2.68);
  });

  it("removes binary floating point noise", () => {
    expect(normalizeAmount(0.1 + 0.2)).toBe(0.3);
    expect(normalizeAmount(19.999999999)).toBe(20);
  });

  it("supports large values", () => {
    expect(normalizeAmount(1_000_000_000.126)).toBe(1_000_000_000.13);
  });

  it("rejects zero and negatives", () => {
    expect(() => normalizeAmount(0)).toThrow("Valor monetario invalido");
    expect(() => normalizeAmount(-5)).toThrow("Valor monetario invalido");
    expect(() => normalizeAmount(-0.001)).toThrow();
  });

  it("rejects values that round down to zero", () => {
    expect(() => normalizeAmount(0.004)).toThrow();
  });

  it("rejects NaN and infinities", () => {
    expect(() => normalizeAmount(Number.NaN)).toThrow();
    expect(() => normalizeAmount(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => normalizeAmount(Number.NEGATIVE_INFINITY)).toThrow();
  });
});
