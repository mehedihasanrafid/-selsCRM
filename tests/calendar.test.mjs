import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const { calendarDays, moveCalendarMonth, boundedDate } = await loadTs(new URL('../src/shared/utils/calendar.ts', import.meta.url));

test('The calendar has six complete Sunday-first weeks across month boundaries', () => {
  const days = calendarDays('2026-11');
  assert.equal(days.length, 42);
  assert.equal(days[0], '2026-11-01');
  assert.equal(days[41], '2026-12-12');
  const leap = calendarDays('2028-02');
  assert.equal(leap[0], '2028-01-30');
  assert.ok(leap.includes('2028-02-29'));
  assert.equal(new Set(leap).size, 42);
});

test('Month and year navigation clamp the day while preserving real calendar dates', () => {
  assert.equal(moveCalendarMonth('2026-01-31', 1), '2026-02-28');
  assert.equal(moveCalendarMonth('2028-01-31', 1), '2028-02-29');
  assert.equal(moveCalendarMonth('2028-02-29', 12), '2029-02-28');
  assert.equal(moveCalendarMonth('2026-12-15', 1), '2027-01-15');
  assert.equal(moveCalendarMonth('2026-01-15', -1), '2025-12-15');
});

test('Date limits keep calendar focus within the allowed range', () => {
  assert.equal(boundedDate('2026-11-17', '2026-11-18', '2026-12-10'), '2026-11-18');
  assert.equal(boundedDate('2027-01-01', '2026-11-18', '2026-12-10'), '2026-12-10');
  assert.equal(boundedDate('2026-11-22', '2026-11-18', '2026-12-10'), '2026-11-22');
});
