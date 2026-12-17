import { describe, it, expect } from "vitest";
import { hasDuplicateNormalizedCategory, normalizeCategoryName } from "@/lib/ui/category-normalization";

describe("normalizeCategoryName", () => {
  it("trims and lowercases", () => {
    expect(normalizeCategoryName("  Alimentação  ")).toBe("alimentação");
    expect(normalizeCategoryName("SAÚDE")).toBe("saúde");
  });

  it("keeps accents (accent-sensitive)", () => {
    expect(normalizeCategoryName("Saude")).not.toBe(normalizeCategoryName("Saúde"));
  });

  it("returns empty for blank input", () => {
    expect(normalizeCategoryName("   ")).toBe("");
    expect(normalizeCategoryName("")).toBe("");
  });
});

describe("hasDuplicateNormalizedCategory", () => {
  const existing = ["Alimentação", "Saúde", "  Lazer "];

  it("detects duplicates ignoring case and surrounding spaces", () => {
    expect(hasDuplicateNormalizedCategory("alimentação", existing)).toBe(true);
    expect(hasDuplicateNormalizedCategory(" SAÚDE ", existing)).toBe(true);
    expect(hasDuplicateNormalizedCategory("lazer", existing)).toBe(true);
  });

  it("does not treat accent variants as duplicates", () => {
    expect(hasDuplicateNormalizedCategory("Saude", existing)).toBe(false);
  });

  it("returns false for blank names and empty lists", () => {
    expect(hasDuplicateNormalizedCategory("  ", existing)).toBe(false);
    expect(hasDuplicateNormalizedCategory("Lazer", [])).toBe(false);
  });
});
