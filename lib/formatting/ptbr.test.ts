import { describe, it, expect } from "vitest";
import {
  formatCurrencyBRL,
  formatDateBR,
  formatMonthLabel,
  formatMonthRefLabel,
  formatMonthYearLabel,
} from "@/lib/formatting/ptbr";

const nbsp = (value: string) => value.replace(/\u00a0/g, " ");

describe("formatCurrencyBRL", () => {
  it("formats positive values", () => {
    expect(nbsp(formatCurrencyBRL(0))).toBe("R$ 0,00");
    expect(nbsp(formatCurrencyBRL(1234.5))).toBe("R$ 1.234,50");
    expect(nbsp(formatCurrencyBRL(1_000_000))).toBe("R$ 1.000.000,00");
  });

  it("rounds to 2 decimals", () => {
    expect(nbsp(formatCurrencyBRL(0.126))).toBe("R$ 0,13");
  });

  it("formats negatives with a minus sign", () => {
    expect(nbsp(formatCurrencyBRL(-10))).toBe("-R$ 10,00");
  });
});

describe("formatDateBR", () => {
  it("formats civil date strings without timezone shift", () => {
    expect(formatDateBR("2026-01-01")).toBe("01/01/2026");
    expect(formatDateBR("2026-12-31")).toBe("31/12/2026");
  });

  it("formats Date objects in local time", () => {
    expect(formatDateBR(new Date(2026, 2, 5))).toBe("05/03/2026");
  });

  it("returns the input for impossible dates and empty for blank without throwing", () => {
    expect(formatDateBR("2026-13-45")).toBe("2026-13-45");
    expect(formatDateBR("")).toBe("");
    expect(formatDateBR(new Date(NaN))).toBe("");
  });
});

describe("formatMonthLabel", () => {
  it("returns a short month and year", () => {
    const label = formatMonthLabel("2026-03-15").toLowerCase();
    expect(label).toContain("mar");
    expect(label).toContain("2026");
  });

  it("accepts Date objects", () => {
    expect(formatMonthLabel(new Date(2026, 8, 1))).toContain("2026");
  });

  it("does not throw on invalid input", () => {
    expect(formatMonthLabel("2026-13-45")).toBe("2026-13-45");
    expect(formatMonthLabel("")).toBe("");
  });
});

describe("formatMonthYearLabel", () => {
  it("formats YYYY-MM as MMM/YYYY in upper case", () => {
    expect(formatMonthYearLabel("2026-01")).toBe("JAN/2026");
    expect(formatMonthYearLabel("2025-12")).toBe("DEZ/2025");
    expect(formatMonthYearLabel(" 2026-05 ")).toBe("MAI/2026");
  });

  it("returns the input unchanged when invalid", () => {
    expect(formatMonthYearLabel("2026-13")).toBe("2026-13");
    expect(formatMonthYearLabel("2026-00")).toBe("2026-00");
    expect(formatMonthYearLabel("abc")).toBe("abc");
    expect(formatMonthYearLabel("")).toBe("");
    expect(formatMonthYearLabel("2026-01-15")).toBe("2026-01-15");
  });
});

describe("formatMonthRefLabel", () => {
  it("formatMonthRefLabel delegates to formatMonthYearLabel", () => {
    expect(formatMonthRefLabel("2026-02")).toBe("FEV/2026");
  });
});
