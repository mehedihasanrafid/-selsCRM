import React from 'react';
import { TextInput, DatePicker } from '../../../shared/ui';

export function TaskScheduleFields({ dueDate, dueTime, onDateChange, onTimeChange, idPrefix, error }: {
  dueDate: string; dueTime: string; onDateChange: (value: string) => void; onTimeChange: (value: string) => void; idPrefix: string; error?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3">
        <DatePicker id={`${idPrefix}-date`} label="Due date" required value={dueDate} onChange={onDateChange} />
        <TextInput id={`${idPrefix}-time`} label="Due time" type="time" required value={dueTime} onChange={(event) => onTimeChange(event.target.value)} />
      </div>
      <p className="text-[11px] text-[#667085]">Bangladesh time (UTC+6).</p>
      {error && <p role="alert" className="text-xs text-[#DB5867]">{error}</p>}
    </div>
  );
}
