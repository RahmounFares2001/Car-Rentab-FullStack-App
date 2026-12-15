import { isValid, parseISO, startOfDay, isWithinInterval, isBefore } from "date-fns";

export function parseDate(date: string | Date): Date {
  if (typeof date === "string") {
    const isoDate = parseISO(date);
    if (isValid(isoDate)) return startOfDay(isoDate);
    const fallback = new Date(date);
    if (isValid(fallback)) return startOfDay(fallback);
    return new Date(NaN);
  }
  return startOfDay(date);
}

export function isDateInPeriods(
  date: Date,
  periods: { startDate: Date; endDate: Date }[]
): boolean {
  const normalized = startOfDay(date);
  return periods.some((period) => {
    if (!isValid(period.startDate) || !isValid(period.endDate)) return false;
    if (isBefore(period.endDate, period.startDate)) return false;
    return isWithinInterval(normalized, {
      start: period.startDate,
      end: period.endDate,
    });
  });
}
