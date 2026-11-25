import type { Task } from '../../types';

export const DHAKA_TIME_ZONE = 'Asia/Dhaka';
const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: DHAKA_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function timestamp(value: string): number {
  if (!value) return NaN;
  if (/^\d{4}-\d{2}-\d{2}/.test(value) && !isDateKey(value.slice(0, 10))) return NaN;
  if (isDateKey(value)) return Date.parse(`${value}T00:00:00+06:00`);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) return Date.parse(`${value}+06:00`);
  if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return Date.parse(value);
  // Legacy activity timestamps include an English month and an explicit year.
  if (/\b\d{4}\b/.test(value) && /[a-z]{3}/i.test(value)) return Date.parse(`${value} GMT+0600`);
  return NaN;
}

export function dhakaDateKey(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return isDateKey(value) ? value : '';
  const date = value instanceof Date ? value : new Date(timestamp(value));
  if (!Number.isFinite(date.getTime())) return '';
  const parts = dateFormatter.formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

export function shiftDate(key: string, days: number): string {
  if (!isDateKey(key)) return '';
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDateKey(key: string, options: Intl.DateTimeFormatOptions = {}): string {
  if (!isDateKey(key)) return 'Date unavailable';
  return new Date(`${key}T12:00:00+06:00`).toLocaleDateString('en-GB', { timeZone: DHAKA_TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric', ...options });
}

export function clockTime(value: string): string {
  const match = value.match(/(?:^|[^\d:])(\d{1,2}):(\d{2})(?:\s*(AM|PM))?(?![\d:])/i);
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || (match[3] ? hour < 1 || hour > 12 : hour > 23)) return '';
  if (match[3]) hour = hour % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function taskDueTimestamp(task: Pick<Task, 'dueDate' | 'dueTime'>): number {
  const time = clockTime(task.dueTime);
  return isDateKey(task.dueDate) && time ? Date.parse(`${task.dueDate}T${time}:00+06:00`) : NaN;
}

export function taskStatus(task: Pick<Task, 'status' | 'dueDate' | 'dueTime'>, now = new Date()): Task['status'] {
  if (task.status === 'completed') return 'completed';
  const due = taskDueTimestamp(task);
  return Number.isFinite(due) && due < now.getTime() ? 'overdue' : 'pending';
}

export function formatTaskDue(task: Pick<Task, 'dueDate' | 'dueTime'>, now = new Date()): string {
  const due = taskDueTimestamp(task);
  if (!Number.isFinite(due)) return 'Check due date and time';
  const today = dhakaDateKey(now);
  const day = task.dueDate === today ? 'Today' : task.dueDate === shiftDate(today, 1) ? 'Tomorrow' : task.dueDate === shiftDate(today, -1) ? 'Yesterday' : formatDateKey(task.dueDate);
  return `${day}, ${new Date(due).toLocaleTimeString('en-US', { timeZone: DHAKA_TIME_ZONE, hour: 'numeric', minute: '2-digit' })}`;
}

export function taskScheduleError(date: string, time: string): string {
  if (!isDateKey(date)) return 'Choose a valid due date.';
  if (!/^\d{2}:\d{2}$/.test(time) || !clockTime(time)) return 'Choose a valid due time.';
  return '';
}

export function sortTasks(a: Task, b: Task): number {
  const first = taskDueTimestamp(a);
  const second = taskDueTimestamp(b);
  return (Number.isFinite(first) ? first : Infinity) - (Number.isFinite(second) ? second : Infinity);
}

export function defaultTaskSchedule(now = new Date()) {
  const due = new Date(now.getTime() + 60 * 60 * 1000);
  return { dueDate: dhakaDateKey(due), dueTime: due.toLocaleTimeString('en-GB', { timeZone: DHAKA_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) };
}
