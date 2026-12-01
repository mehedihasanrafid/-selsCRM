/**
 * Timezone (Asia/Dhaka, UTC+06:00) and Exact Decimal BDT Currency Utilities.
 * Never uses floating-point arithmetic for authoritative financial totals.
 */

export const DHAKA_TIME_ZONE = 'Asia/Dhaka';
export const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

const dhakaPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DHAKA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function isValidDateKey(value?: string | null): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidMonthKey(value?: string | null): boolean {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return false;
  return isValidDateKey(`${value}-01`);
}

export function dhakaDateKey(value: Date | string = new Date()): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return isValidDateKey(value) ? value : '';
  }
  const d = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  const parts = dhakaPartsFormatter.formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return y && m && day ? `${y}-${m}-${day}` : '';
}

export function shiftDateKey(key: string, days: number): string {
  if (!isValidDateKey(key)) return '';
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Converts inclusive Dhaka local calendar date bounds [startDateKey, endDateKey]
 * into [utcStartInclusive, utcEndExclusive] Date instants for MySQL DATETIME(3) queries.
 * Example: '2026-11-21' in Asia/Dhaka -> [2026-11-20T18:00:00.000Z, 2026-11-21T18:00:00.000Z)
 */
export function dhakaDateRangeToUtcBounds(
  startDateKey: string,
  endDateKey: string
): { startUtc: Date; endExclusiveUtc: Date } {
  if (!isValidDateKey(startDateKey) || !isValidDateKey(endDateKey) || startDateKey > endDateKey) {
    throw new Error(`Invalid date range: ${startDateKey} to ${endDateKey}`);
  }
  const nextDayKey = shiftDateKey(endDateKey, 1);
  const startUtc = new Date(`${startDateKey}T00:00:00.000+06:00`);
  const endExclusiveUtc = new Date(`${nextDayKey}T00:00:00.000+06:00`);
  return { startUtc, endExclusiveUtc };
}

export function normalizeClockTime(value?: string | null): string {
  if (!value) return '';
  const match = value.match(/(?:^|[^\d:])(\d{1,2}):(\d{2})(?:\s*(AM|PM))?(?![\d:])/i);
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || (match[3] ? hour < 1 || hour > 12 : hour > 23)) return '';
  if (match[3]) {
    hour = (hour % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function dhakaDateAndTimeToUtc(dateKey: string, timeStr: string): Date | null {
  if (!isValidDateKey(dateKey)) return null;
  const normTime = normalizeClockTime(timeStr);
  if (!normTime) return null;
  const d = new Date(`${dateKey}T${normTime}:00.000+06:00`);
  return Number.isFinite(d.getTime()) ? d : null;
}

export function deriveTaskStatus(
  storedStatus: 'pending' | 'completed',
  dueAt: Date | string,
  now: Date = new Date()
): 'pending' | 'completed' | 'overdue' {
  if (storedStatus === 'completed') return 'completed';
  const dueMs = dueAt instanceof Date ? dueAt.getTime() : new Date(dueAt).getTime();
  return Number.isFinite(dueMs) && dueMs < now.getTime() ? 'overdue' : 'pending';
}

export type PeriodPreset = 'today' | 'week' | 'month' | 'lastMonth' | 'quarter' | 'custom';

export function getDhakaPeriodRange(
  preset: PeriodPreset,
  now: Date = new Date(),
  customStart?: string,
  customEnd?: string
): {
  startKey: string;
  endKey: string;
  startUtc: Date;
  endExclusiveUtc: Date;
  previousStartKey: string;
  previousEndKey: string;
  previousStartUtc: Date;
  previousEndExclusiveUtc: Date;
} {
  const today = dhakaDateKey(now);
  let startKey = today;
  let endKey = today;
  let prevStartKey = shiftDateKey(today, -1);
  let prevEndKey = shiftDateKey(today, -1);

  if (preset === 'today') {
    startKey = today;
    endKey = today;
  } else if (preset === 'week') {
    // Sunday-Saturday week in Asia/Dhaka
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
    startKey = shiftDateKey(today, -weekday);
    endKey = shiftDateKey(startKey, 6);
    prevStartKey = shiftDateKey(startKey, -7);
    prevEndKey = shiftDateKey(startKey, -1);
  } else if (preset === 'month' || preset === 'lastMonth' || preset === 'quarter') {
    const [year, month] = today.split('-').map(Number);
    const quarterOffset = -((month - 1) % 3);
    const offset = preset === 'lastMonth' ? -1 : preset === 'quarter' ? quarterOffset : 0;
    const count = preset === 'quarter' ? 3 : 1;

    const calcMonths = (mOffset: number) => {
      const s = new Date(Date.UTC(year, month - 1 + mOffset, 1));
      const e = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + count, 0));
      return [s.toISOString().slice(0, 10), e.toISOString().slice(0, 10)] as const;
    };
    [startKey, endKey] = calcMonths(offset);
    [prevStartKey, prevEndKey] = calcMonths(offset - count);
  } else if (preset === 'custom') {
    if (!customStart || !customEnd || !isValidDateKey(customStart) || !isValidDateKey(customEnd) || customStart > customEnd) {
      throw new Error('Choose a valid custom start and end date.');
    }
    startKey = customStart;
    endKey = customEnd;
    const daysSpan =
      Math.round(
        (new Date(`${endKey}T00:00:00Z`).getTime() - new Date(`${startKey}T00:00:00Z`).getTime()) /
          (24 * 3600 * 1000)
      ) + 1;
    prevStartKey = shiftDateKey(startKey, -daysSpan);
    prevEndKey = shiftDateKey(startKey, -1);
  }

  const currentBounds = dhakaDateRangeToUtcBounds(startKey, endKey);
  const prevBounds = dhakaDateRangeToUtcBounds(prevStartKey, prevEndKey);

  return {
    startKey,
    endKey,
    startUtc: currentBounds.startUtc,
    endExclusiveUtc: currentBounds.endExclusiveUtc,
    previousStartKey: prevStartKey,
    previousEndKey: prevEndKey,
    previousStartUtc: prevBounds.startUtc,
    previousEndExclusiveUtc: prevBounds.endExclusiveUtc,
  };
}

/**
 * Exact BDT Decimal Arithmetic using BigInt Paisa (1 BDT = 100 Paisa).
 */
export function parseMoneyToPaisa(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined || value === '') return 0n;
  const str = String(value).trim();
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(str)) {
    throw new Error(`Invalid monetary amount: ${value}`);
  }
  const negative = str.startsWith('-');
  const clean = negative ? str.slice(1) : str;
  const [wholePart, fracPart = ''] = clean.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const paisa = BigInt(wholePart) * 100n + BigInt(paddedFrac);
  return negative ? -paisa : paisa;
}

export function formatPaisaToDecimal(paisa: bigint): string {
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const whole = abs / 100n;
  const frac = abs % 100n;
  return `${negative ? '-' : ''}${whole.toString()}.${frac.toString().padStart(2, '0')}`;
}

export function normalizeDecimalString(value: string | number | null | undefined): string {
  return formatPaisaToDecimal(parseMoneyToPaisa(value));
}

export function optionalMoney(value: string | number | null | undefined): string | null {
  return value === null || value === undefined || value === '' ? null : normalizeDecimalString(value);
}

export function sumDecimalStrings(values: Array<string | number | null | undefined>): string {
  let total = 0n;
  for (const v of values) {
    total += parseMoneyToPaisa(v);
  }
  return formatPaisaToDecimal(total);
}

export function weightedDecimalValue(
  value: string | number | null | undefined,
  probabilityPct: number
): string {
  const paisa = parseMoneyToPaisa(value);
  const prob = BigInt(Math.max(0, Math.min(100, Math.round(probabilityPct))));
  const weighted = (paisa * prob + 50n) / 100n;
  return formatPaisaToDecimal(weighted);
}

export function decimalToPresentationNumber(value: string | number | null | undefined): number {
  const dec = normalizeDecimalString(value);
  return Number(dec);
}
