import { describe, it, expect } from "vitest";
import { extractDigits, formatBrlFromDigits, parseBrlDisplayToAmount } from "@/lib/formatting/brl-currency-mask";

const nbsp = (value: string) => value.replace(/\u00a0/g, " ");

describe("extractDigits", () => {
  it("keeps only digits", () => {
    expect(extractDigits("R$ 1.234,56")).toBe("123456");
    expect(extractDigits("abc")).toBe("");
    expect(extractDigits("")).toBe("");
    expect(extractDigits("-12")).toBe("12");
  });
});

describe("formatBrlFromDigits", () => {
  it("formats a typing sequence from the cents", () => {
    expect(nbsp(formatBrlFromDigits("1"))).toBe("R$ 0,01");
    expect(nbsp(formatBrlFromDigits("12"))).toBe("R$ 0,12");
    expect(nbsp(formatBrlFromDigits("123"))).toBe("R$ 1,23");
    expect(nbsp(formatBrlFromDigits("1234"))).toBe("R$ 12,34");
    expect(nbsp(formatBrlFromDigits("123456"))).toBe("R$ 1.234,56");
    expect(nbsp(formatBrlFromDigits("123456789"))).toBe("R$ 1.234.567,89");
  });

  it("ignores leading zeros", () => {
    expect(nbsp(formatBrlFromDigits("0001"))).toBe("R$ 0,01");
    expect(nbsp(formatBrlFromDigits("00150"))).toBe("R$ 1,50");
  });

  it("returns an empty string for empty or zero input", () => {
    expect(formatBrlFromDigits("")).toBe("");
    expect(formatBrlFromDigits("0")).toBe("");
    expect(formatBrlFromDigits("0000")).toBe("");
  });

  it("handles non digit input as empty", () => {
    expect(formatBrlFromDigits("abc")).toBe("");
  });
});

describe("parseBrlDisplayToAmount", () => {
  it("parses formatted display values back to reais", () => {
    expect(parseBrlDisplayToAmount("R$ 0,01")).toBe(0.01);
    expect(parseBrlDisplayToAmount("R$ 1.234,56")).toBe(1234.56);
    expect(parseBrlDisplayToAmount("R$\u00a012,00")).toBe(12);
  });

  it("returns 0 when there are no digits", () => {
    expect(parseBrlDisplayToAmount("")).toBe(0);
    expect(parseBrlDisplayToAmount("R$")).toBe(0);
  });

  it("round-trips with formatBrlFromDigits", () => {
    for (const digits of ["1", "99", "100", "123456", "99999999"]) {
      expect(parseBrlDisplayToAmount(formatBrlFromDigits(digits))).toBe(Number(digits) / 100);
    }
  });
});
