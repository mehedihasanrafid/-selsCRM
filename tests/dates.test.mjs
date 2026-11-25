import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTs } from './loadTs.mjs';
const dates = await loadTs(new URL('../src/shared/utils/dates.ts', import.meta.url));
const now = new Date('2026-11-22T06:00:00Z');

test('Bangladesh midnight is independent of the machine timezone', () => {
  assert.equal(dates.dhakaDateKey('2026-11-21T18:00:00Z'), '2026-11-22');
  assert.equal(dates.dhakaDateKey('2026-11-21T17:59:59Z'), '2026-11-21');
  assert.equal(dates.timestamp('2026-11-22T12:00:00'), now.getTime());
});

test('Legacy Today/Yesterday wording never overrides a stored task date', () => {
  const task = { dueDate: '2026-11-20', dueTime: 'Today, 2:30 PM', status: 'pending' };
  assert.equal(dates.taskDueTimestamp(task), Date.parse('2026-11-20T14:30:00+06:00'));
  assert.equal(dates.taskStatus(task, now), 'overdue');
  assert.ok(!dates.formatTaskDue(task, now).startsWith('Today'));
});

test('Tasks become overdue at the actual due time and completed tasks stay completed', () => {
  const task = { dueDate: '2026-11-22', dueTime: '12:00', status: 'pending' };
  assert.equal(dates.taskStatus(task, now), 'pending');
  assert.equal(dates.taskStatus(task, new Date(now.getTime() + 1)), 'overdue');
  assert.equal(dates.taskStatus({ ...task, status: 'completed' }, new Date('2026-12-01')), 'completed');
  assert.equal(dates.taskStatus({ ...task, dueDate: '2026-11-23', status: 'overdue' }, now), 'pending');
});

test('Invalid schedules are shown for correction rather than guessed', () => {
  assert.ok(dates.taskScheduleError('2026-02-30', '12:00'));
  assert.ok(dates.taskScheduleError('2026-11-22', '25:00'));
  assert.ok(dates.taskScheduleError('2026-11-22', '12:99'));
  assert.equal(dates.formatTaskDue({ dueDate: 'bad', dueTime: 'Tomorrow' }, now), 'Check due date and time');
});

test('Clock conversion handles noon, midnight and next-day scheduling', () => {
  assert.equal(dates.clockTime('12:00 AM'), '00:00');
  assert.equal(dates.clockTime('12:00 PM'), '12:00');
  assert.equal(dates.clockTime('Tomorrow, 3:45 PM'), '15:45');
  assert.equal(dates.clockTime('0:00 AM'), '');
  assert.equal(dates.clockTime('123:00'), '');
  assert.deepEqual(dates.defaultTaskSchedule(new Date('2026-11-22T17:30:00Z')), { dueDate: '2026-11-23', dueTime: '00:30' });
});

test('Malformed ISO calendar dates are excluded instead of rolling into the next month', () => {
  assert.equal(dates.dhakaDateKey('2026-02-30T12:00:00Z'), '');
  assert.equal(dates.dhakaDateKey('2026-02-30T12:00:00'), '');
});
