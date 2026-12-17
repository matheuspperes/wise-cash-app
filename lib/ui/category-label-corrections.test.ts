import { describe, it, expect } from "vitest";
import { categoryMatchesFilter, correctCategoryLabel } from "@/lib/ui/category-label-corrections";

describe("correctCategoryLabel", () => {
  it("restores accents for known categories", () => {
    expect(correctCategoryLabel("salario")).toBe("Salário");
    expect(correctCategoryLabel("bonus")).toBe("Bônus");
    expect(correctCategoryLabel("educacao")).toBe("Educação");
    expect(correctCategoryLabel("recreacao")).toBe("Recreação");
    expect(correctCategoryLabel("saude")).toBe("Saúde");
    expect(correctCategoryLabel("servicos")).toBe("Serviços");
    expect(correctCategoryLabel("transferencias")).toBe("Transferências");
  });

  it("matches ignoring case, accents and surrounding spaces", () => {
    expect(correctCategoryLabel("  SALARIO ")).toBe("Salário");
    expect(correctCategoryLabel("Saúde")).toBe("Saúde");
    expect(correctCategoryLabel("SAUDE")).toBe("Saúde");
  });

  it("keeps unknown labels trimmed but otherwise unchanged", () => {
    expect(correctCategoryLabel("  Mercado  ")).toBe("Mercado");
    expect(correctCategoryLabel("alimentacao")).toBe("alimentacao");
  });

  it("falls back to Outros for empty values", () => {
    expect(correctCategoryLabel("")).toBe("Outros");
    expect(correctCategoryLabel("   ")).toBe("Outros");
    expect(correctCategoryLabel(null)).toBe("Outros");
    expect(correctCategoryLabel(undefined)).toBe("Outros");
  });
});

describe("categoryMatchesFilter", () => {
  it("matches everything when filter is blank", () => {
    expect(categoryMatchesFilter("c1", "Saúde", "")).toBe(true);
    expect(categoryMatchesFilter("c1", "Saúde", "   ")).toBe(true);
  });

  it("matches by name ignoring accents and case", () => {
    expect(categoryMatchesFilter("c1", "Saúde", "saude")).toBe(true);
    expect(categoryMatchesFilter("c1", "Saude", "SAÚDE")).toBe(true);
  });

  it("matches by id", () => {
    expect(categoryMatchesFilter("Cat-1", "Saúde", "cat-1")).toBe(true);
  });

  it("requires exact (not partial) match", () => {
    expect(categoryMatchesFilter("c1", "Saúde", "sau")).toBe(false);
    expect(categoryMatchesFilter("c1", "Saúde", "lazer")).toBe(false);
  });
});
