import { describe, it, expect } from "vitest";
import { selectSeriesWindowByMode } from "@/lib/services/dashboard-series-window";
import type { MonthlyPoint } from "@/lib/repositories/monthly-summary-repository";

function point(monthRef: string): MonthlyPoint {
  return { monthRef, month: monthRef, income: 1, expense: 1, net: 0 };
}

const series = [
  "2026-04", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-05",
].map(point);

const refs = (points: MonthlyPoint[]) => points.map((p) => p.monthRef);

describe("selectSeriesWindowByMode", () => {
  it("historico selects the last N months ending in the current month, crossing the year boundary", () => {
    const result = selectSeriesWindowByMode(series, 3, "historico", new Date(2026, 0, 15));
    expect(refs(result)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });

  it("previsoes selects the current month and the next N-1 months, crossing the year boundary", () => {
    const result = selectSeriesWindowByMode(series, 3, "previsoes", new Date(2025, 10, 20));
    expect(refs(result)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });

  it("sorts ascending regardless of input order", () => {
    const result = selectSeriesWindowByMode(series, 12, "historico", new Date(2026, 4, 1));
    expect(refs(result)).toEqual([...refs(result)].sort());
    expect(result).toHaveLength(8);
  });

  it("clamps months below 1 to a single month", () => {
    expect(refs(selectSeriesWindowByMode(series, 0, "historico", new Date(2026, 1, 10)))).toEqual(["2026-02"]);
    expect(refs(selectSeriesWindowByMode(series, -5, "previsoes", new Date(2026, 1, 10)))).toEqual(["2026-02"]);
  });

  it("floors fractional month counts", () => {
    expect(refs(selectSeriesWindowByMode(series, 2.9, "historico", new Date(2026, 1, 10)))).toEqual(["2026-01", "2026-02"]);
  });

  it("returns empty for an empty series or when nothing falls in the window", () => {
    expect(selectSeriesWindowByMode([], 6, "historico", new Date(2026, 0, 1))).toEqual([]);
    expect(selectSeriesWindowByMode(series, 1, "previsoes", new Date(2030, 0, 1))).toEqual([]);
  });

  it("does not mutate the input series", () => {
    const copy = [...series];
    selectSeriesWindowByMode(series, 3, "historico", new Date(2026, 0, 15));
    expect(series).toEqual(copy);
  });

  it("does not skip months for end-of-month reference dates", () => {
    const result = selectSeriesWindowByMode(series, 2, "historico", new Date(2026, 2, 31));
    expect(refs(result)).toEqual(["2026-02", "2026-03"]);
  });
});
