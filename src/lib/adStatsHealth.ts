export interface DailyImpressions { date: string; impression: number }
/** Provider dates are UTC; only adjacent, finished days can indicate a daily drop. */
export function completedDayDrop(rows: DailyImpressions[], today: string) {
  const complete = rows.filter(row => row.date < today).sort((a, b) => a.date.localeCompare(b.date));
  const last = complete[complete.length - 1], before = complete[complete.length - 2];
  if (!last || !before || before.impression <= 100 || last.impression >= before.impression * 0.5) return null;
  if (Date.parse(last.date) - Date.parse(before.date) !== 86_400_000) return null;
  return { before, last };
}
