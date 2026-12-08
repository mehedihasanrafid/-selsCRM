import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../utils/formatters';
import { dhakaDateKey, formatDateKey, isDateKey, shiftDate } from '../utils/dates';
import { boundedDate, calendarDays, moveCalendarMonth } from '../utils/calendar';

interface DatePickerProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  invalid?: boolean;
  describedBy?: string;
  compact?: boolean;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DatePicker({ id, label, ariaLabel, value, onChange, min, max, required, disabled, error, invalid, describedBy, compact }: DatePickerProps) {
  const generatedId = useId();
  const fieldId = id || `date-${generatedId}`;
  const dialogId = `${fieldId}-calendar`;
  const [open, setOpen] = useState(false);
  const [focusedDate, setFocusedDate] = useState('');
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const today = dhakaDateKey(new Date());
  const activeDate = focusedDate || boundedDate(isDateKey(value) ? value : today, min, max);
  const month = activeDate.slice(0, 7);
  const [year, monthNumber] = month.split('-').map(Number);
  const days = calendarDays(month);
  const currentYear = Number(today.slice(0, 4));
  const firstYear = Math.max(1, Number(min?.slice(0, 4)) || Math.min(currentYear - 100, year - 10));
  const lastYear = Math.min(9999, max && max !== '9999-12-31' ? Number(max.slice(0, 4)) : Math.max(currentYear + 20, year + 10));
  const years = Array.from({ length: Math.max(0, lastYear - firstYear + 1) }, (_, index) => firstYear + index);
  const available = (date: string) => isDateKey(date) && (!min || date >= min) && (!max || date <= max);
  const close = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };
  const show = () => {
    setFocusedDate(boundedDate(isDateKey(value) ? value : today, min, max));
    setOpen(true);
  };
  const choose = (date: string) => {
    if (!available(date)) return;
    onChange(date);
    close(true);
  };
  const moveMonth = (amount: number) => {
    const next = moveCalendarMonth(activeDate, amount);
    if (next) setFocusedDate(boundedDate(next, min, max));
  };

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = triggerRef.current?.getBoundingClientRect();
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const below = anchor.bottom + 8;
      const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, anchor.top - height - 8);
      setPosition({ top: Math.min(top, Math.max(8, window.innerHeight - height - 8)), left: Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8)) });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${activeDate}"]`)?.focus();
  }, [open, activeDate]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onDayKey = (event: React.KeyboardEvent, date: string) => {
    let next = '';
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (event.key === 'ArrowLeft') next = shiftDate(date, -1);
    if (event.key === 'ArrowRight') next = shiftDate(date, 1);
    if (event.key === 'ArrowUp') next = shiftDate(date, -7);
    if (event.key === 'ArrowDown') next = shiftDate(date, 7);
    if (event.key === 'Home') next = shiftDate(date, -weekday);
    if (event.key === 'End') next = shiftDate(date, 6 - weekday);
    if (event.key === 'PageUp') next = moveCalendarMonth(date, event.shiftKey ? -12 : -1);
    if (event.key === 'PageDown') next = moveCalendarMonth(date, event.shiftKey ? 12 : 1);
    if (next) { event.preventDefault(); setFocusedDate(boundedDate(next, min, max)); }
  };

  return (
    <div ref={rootRef} className={compact ? 'min-w-0' : 'w-full min-w-0'}>
      {label && <label id={`${fieldId}-label`} htmlFor={fieldId} className="block text-xs font-semibold text-[#18213D] mb-1.5">{label}</label>}
      <button ref={triggerRef} id={fieldId} type="button" disabled={disabled} aria-label={ariaLabel}
        aria-labelledby={!ariaLabel && label ? `${fieldId}-label ${fieldId}-value` : undefined}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? dialogId : undefined}
        aria-invalid={!!error || invalid || undefined} aria-describedby={error ? `${fieldId}-error` : describedBy}
        onClick={() => open ? close() : show()}
        onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); show(); } }}
        className={cn('flex items-center justify-between gap-2 text-left rounded-[5px] text-[#18213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors', compact ? 'px-2 py-1 text-xs font-semibold hover:bg-[#F6F7FC]' : 'w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] hover:border-[#6558DC]', (error || invalid) && 'border-[#DB5867]')}>
        <span id={`${fieldId}-value`} className={cn('truncate', !value && 'text-[#667085]')}>{isDateKey(value) ? formatDateKey(value) : 'Select date'}</span>
        <Calendar className="w-4 h-4 text-[#6558DC] shrink-0" />
      </button>
      <input type="date" value={isDateKey(value) ? value : ''} min={min} max={max || '9999-12-31'} required={required} disabled={disabled}
        tabIndex={-1} aria-hidden="true" className="sr-only pointer-events-none" onChange={(event) => onChange(event.target.value)} onInvalid={(event) => { event.preventDefault(); show(); }} />
      {error && <p id={`${fieldId}-error`} className="text-xs text-[#DB5867] mt-1">{error}</p>}
      {open && createPortal(
        <div ref={panelRef} id={dialogId} role="dialog" aria-label={`${ariaLabel || label?.replace(/\s*\*$/, '') || 'Choose date'} calendar`}
          style={{ position: 'fixed', top: position.top, left: position.left, width: 'min(296px, calc(100vw - 16px))', maxHeight: 'calc(100vh - 16px)', zIndex: 100 }}
          className="bg-white border border-[#DCE1EE] rounded-xl shadow-[0_12px_40px_rgba(24,33,61,0.18)] p-3 overflow-y-auto text-[#18213D]"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
            if (event.key === 'Tab') close(true);
          }}>
          <div className="flex items-center justify-between gap-1 mb-3">
            <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} disabled={!!min && month <= min.slice(0, 7)} className="calendar-nav"><ChevronLeft className="w-4 h-4" /></button>
            <div className="flex items-center gap-1">
              <select aria-label="Calendar month" value={monthNumber} onChange={(event) => moveMonth(Number(event.target.value) - monthNumber)} className="calendar-select">
                {months.map((name, index) => {
                  const key = `${year}-${String(index + 1).padStart(2, '0')}`;
                  return <option key={name} value={index + 1} disabled={!!min && key < min.slice(0, 7) || !!max && key > max.slice(0, 7)}>{name}</option>;
                })}
              </select>
              <select aria-label="Calendar year" value={year} onChange={(event) => moveMonth((Number(event.target.value) - year) * 12)} className="calendar-select">
                {years.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <button type="button" aria-label="Next month" onClick={() => moveMonth(1)} disabled={!!max && month >= max.slice(0, 7)} className="calendar-nav"><ChevronRight className="w-4 h-4" /></button>
          </div>
          <div role="grid" aria-label={`${months[monthNumber - 1]} ${year}`}>
            <div role="row" className="grid grid-cols-7 mb-1">{weekdays.map((day) => <span role="columnheader" key={day} className="text-center text-[11px] font-medium text-[#667085] py-1">{day}</span>)}</div>
            {Array.from({ length: 6 }, (_, row) => <div key={row} role="row" className="grid grid-cols-7 gap-y-1">
              {days.slice(row * 7, row * 7 + 7).map((date) => <div key={date} role="gridcell" aria-selected={date === value} className="flex justify-center">
                <button type="button" data-date={date} aria-label={formatDateKey(date, { weekday: 'long', month: 'long' })}
                  aria-current={date === today ? 'date' : undefined} disabled={!available(date)} tabIndex={date === activeDate ? 0 : -1}
                  onClick={() => choose(date)} onKeyDown={(event) => onDayKey(event, date)}
                  className={cn('calendar-day', date.slice(0, 7) !== month && 'calendar-outside', date === today && 'calendar-today', date === value && 'calendar-selected')}>
                  {Number(date.slice(8))}
                </button>
              </div>)}
            </div>)}
          </div>
          <div className="flex items-center justify-between border-t border-[#DCE1EE] mt-3 pt-2">
            <button type="button" onClick={() => choose(today)} disabled={!available(today)} className="text-xs text-[#6558DC] font-semibold px-2 py-1.5 rounded hover:bg-[#F6F7FC] disabled:opacity-40">Today</button>
            {!required && <button type="button" onClick={() => { onChange(''); close(true); }} className="text-xs text-[#667085] px-2 py-1.5 rounded hover:bg-[#F6F7FC]">Clear</button>}
          </div>
        </div>, document.body)}
    </div>
  );
}
