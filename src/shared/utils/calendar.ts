import { isDateKey, shiftDate } from './dates';

export function calendarDays(month: string): string[] {
  const first = `${month.slice(0, 7)}-01`;
  if (!isDateKey(first)) return [];
  const weekday = new Date(`${first}T12:00:00Z`).getUTCDay();
  return Array.from({ length: 42 }, (_, index) => shiftDate(first, index - weekday));
}

export function moveCalendarMonth(date: string, amount: number): string {
  if (!isDateKey(date)) return '';
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1 + amount, 1));
  // Date.UTC treats years 0–99 specially; use the full-year setter instead.
  next.setUTCFullYear(year, month - 1 + amount, 1);
  const last = new Date(next);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  next.setUTCDate(Math.min(day, last.getUTCDate()));
  const result = next.toISOString().slice(0, 10);
  return isDateKey(result) ? result : '';
}

export function boundedDate(date: string, min?: string, max?: string): string {
  if (min && isDateKey(min) && date < min) return min;
  if (max && isDateKey(max) && date > max) return max;
  return date;
}
