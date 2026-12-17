import { MonthlyPoint } from "@/lib/repositories/monthly-summary-repository";
import { shiftMonthRef, toLocalCivilMonthRef } from "@/lib/formatting/civil-date";
import { DashboardViewMode } from "@/lib/ui/dashboard-view-mode";

export function selectSeriesWindowByMode(series: MonthlyPoint[], months: number, mode: DashboardViewMode, referenceDate = new Date()) {
  const safeMonths = Math.max(1, Math.floor(months));
  const currentMonthRef = toLocalCivilMonthRef(referenceDate);

  const from = mode === "historico" ? shiftMonthRef(currentMonthRef, -(safeMonths - 1)) : currentMonthRef;
  const to = mode === "historico" ? currentMonthRef : shiftMonthRef(currentMonthRef, safeMonths - 1);

  return series
    .filter((point) => point.monthRef >= from && point.monthRef <= to)
    .sort((left, right) => (left.monthRef > right.monthRef ? 1 : -1));
}
