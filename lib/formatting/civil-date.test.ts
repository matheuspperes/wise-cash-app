import { describe, expect, it } from "vitest";

import {
  buildCivilDateFromParts,
  buildCivilMonthRefFromParts,
  isValidCivilDate,
  monthRefToDate,
  normalizeCivilDateString,
  shiftMonthRef,
  toMonthRef,
  toLocalCivilDate,
  toLocalCivilDateString,
  toLocalCivilMonthRef,
} from "./civil-date";

describe("test environment", () => {
  it("runs in a non-UTC timezone (America/Sao_Paulo)", () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(180);
  });
});

describe("buildCivil*FromParts", () => {
  it("pads month and day and treats month as zero-based", () => {
    expect(buildCivilDateFromParts(2026, 0, 5)).toBe("2026-01-05");
    expect(buildCivilMonthRefFromParts(2026, 11)).toBe("2026-12");
  });
});

describe("toLocalCivilDate", () => {
  it("parses YYYY-MM-DD as local midnight without timezone shift", () => {
    const d = toLocalCivilDate("2026-03-01");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 1]);
    expect(d.getHours()).toBe(0);
  });

  it("drops the time part of a Date", () => {
    const d = toLocalCivilDate(new Date(2026, 5, 15, 23, 59));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 5, 15, 0]);
  });

  it("returns an invalid Date for garbage input", () => {
    expect(Number.isNaN(toLocalCivilDate("not-a-date").getTime())).toBe(true);
  });
});

describe("toLocalCivilDateString", () => {
  it("keeps YYYY-MM-DD stable", () => {
    expect(toLocalCivilDateString("2026-01-01")).toBe("2026-01-01");
    expect(toLocalCivilDateString("2026-12-31")).toBe("2026-12-31");
  });

  it("uses local calendar parts of a Date (late evening does not roll over)", () => {
    expect(toLocalCivilDateString(new Date(2026, 0, 31, 23, 30))).toBe("2026-01-31");
  });
});

describe("invalid input never leaks NaN", () => {
  it("toLocalCivilDateString returns the trimmed string or empty for invalid Date", () => {
    expect(toLocalCivilDateString("garbage")).toBe("garbage");
    expect(toLocalCivilDateString(new Date(NaN))).toBe("");
  });

  it("toLocalCivilMonthRef returns empty for invalid Date", () => {
    expect(toLocalCivilMonthRef(new Date(NaN))).toBe("");
  });
});

describe("toLocalCivilMonthRef", () => {
  it("accepts YYYY-MM and YYYY-MM-DD", () => {
    expect(toLocalCivilMonthRef("2026-02")).toBe("2026-02");
    expect(toLocalCivilMonthRef("2026-02-28")).toBe("2026-02");
  });

  it("accepts a Date", () => {
    expect(toLocalCivilMonthRef(new Date(2026, 11, 31, 22, 0))).toBe("2026-12");
  });

  it("returns the raw string when it cannot be parsed", () => {
    expect(toLocalCivilMonthRef("abc")).toBe("abc");
  });
});

describe("normalizeCivilDateString", () => {
  it("returns trimmed YYYY-MM-DD untouched", () => {
    expect(normalizeCivilDateString(" 2026-07-04 ")).toBe("2026-07-04");
  });

  it("normalizes a Date", () => {
    expect(normalizeCivilDateString(new Date(2026, 6, 4, 21))).toBe("2026-07-04");
  });

  it("returns garbage input trimmed and unchanged, never a NaN string", () => {
    expect(normalizeCivilDateString("garbage")).toBe("garbage");
    expect(normalizeCivilDateString("  garbage  ")).toBe("garbage");
  });

  it("returns an empty string for empty or whitespace-only input", () => {
    expect(normalizeCivilDateString("")).toBe("");
    expect(normalizeCivilDateString("   ")).toBe("");
  });

  it("returns an empty string for an invalid Date", () => {
    expect(normalizeCivilDateString(new Date(NaN))).toBe("");
  });

  it("leaves well-formed but out-of-range YYYY-MM-DD untouched (rejected by downstream validation)", () => {
    expect(normalizeCivilDateString("2026-13-45")).toBe("2026-13-45");
  });

  it("never contains NaN for any invalid input", () => {
    for (const input of ["garbage", "", " ", "2026-xx-01", "31/12/2026x"]) {
      expect(normalizeCivilDateString(input)).not.toContain("NaN");
    }
  });
});

describe("isValidCivilDate", () => {
  it("accepts real calendar dates", () => {
    expect(isValidCivilDate("2026-12-31")).toBe(true);
    expect(isValidCivilDate("2024-02-29")).toBe(true);
  });

  it("rejects impossible dates", () => {
    expect(isValidCivilDate("2026-13-45")).toBe(false);
    expect(isValidCivilDate("2026-02-30")).toBe(false);
    expect(isValidCivilDate("2026-02-29")).toBe(false);
    expect(isValidCivilDate("2026-00-10")).toBe(false);
  });

  it("rejects malformed shapes (callers must trim first)", () => {
    expect(isValidCivilDate("")).toBe(false);
    expect(isValidCivilDate(" 2026-01-01 ")).toBe(false);
    expect(isValidCivilDate("2026-1-1")).toBe(false);
  });
});

describe("shiftMonthRef", () => {
  it("shifts forward and back across year boundaries", () => {
    expect(shiftMonthRef("2026-11", 3)).toBe("2027-02");
    expect(shiftMonthRef("2026-02", -3)).toBe("2025-11");
  });

  it("handles delta 0, -12 and +13", () => {
    expect(shiftMonthRef("2026-05", 0)).toBe("2026-05");
    expect(shiftMonthRef("2026-05", -12)).toBe("2025-05");
    expect(shiftMonthRef("2026-05", 13)).toBe("2027-06");
  });

  it("throws on invalid monthRef", () => {
    expect(() => shiftMonthRef("abc", 1)).toThrow();
  });

  it("normalizes out-of-range legacy months instead of throwing", () => {
    expect(shiftMonthRef("2026-13", 1)).toBe("2027-02");
    expect(shiftMonthRef("2026-00", 0)).toBe("2025-12");
  });
});

describe("monthRefToDate", () => {
  it("returns the first day of the month in local time", () => {
    const date = monthRefToDate("2026-03");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 1]);
  });

  it("throws on invalid input", () => {
    expect(() => monthRefToDate("2026-13")).toThrow();
    expect(() => monthRefToDate("abc")).toThrow();
  });
});

describe("toMonthRef", () => {
  it("derives the month ref from civil date strings and Dates", () => {
    expect(toMonthRef("2026-01-31")).toBe("2026-01");
    expect(toMonthRef(new Date(2025, 11, 31))).toBe("2025-12");
  });

  it("throws on invalid input", () => {
    expect(() => toMonthRef("abc")).toThrow();
    expect(() => toMonthRef(new Date(NaN))).toThrow();
  });
});
