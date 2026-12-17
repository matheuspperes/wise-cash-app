import { describe, it, expect } from "vitest";
import { normalizeTextForSearch } from "@/lib/repositories/text-normalization";

describe("normalizeTextForSearch", () => {
  it("removes accents, lowercases and trims", () => {
    expect(normalizeTextForSearch("  Ação Çedilha ÃÕ  ")).toBe("acao cedilha ao");
  });

  it("handles precomposed and decomposed forms equally", () => {
    expect(normalizeTextForSearch("e\u0301")).toBe("e");
    expect(normalizeTextForSearch("é")).toBe("e");
  });

  it("returns empty for null, undefined and empty", () => {
    expect(normalizeTextForSearch(null)).toBe("");
    expect(normalizeTextForSearch(undefined)).toBe("");
    expect(normalizeTextForSearch("")).toBe("");
    expect(normalizeTextForSearch("   ")).toBe("");
  });

  it("keeps inner whitespace and punctuation", () => {
    expect(normalizeTextForSearch("A  B-C")).toBe("a  b-c");
  });
});
