import React from 'react';
import {dhakaDateKey, shiftDate} from '../../../shared/utils/dates';
import { Card } from '../../../shared/ui';
import { Meeting } from '../../../types';

export function weekDays(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const start = shiftDate(date, -((weekday+6)%7));
  const today = dhakaDateKey(new Date());
  return Array.from({length:5},(_,index)=>{const key=shiftDate(start,index);return {date:key,label:new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})+(key===today?' (Today)':'')};});
}

export const TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
];

interface WeeklyCalendarGridProps {
  weekDate?: string;
  visibleMeetings: Meeting[];
  onBookSlot: (date: string, slot: string) => void;
  onSelectMeetingForOutcome: (meeting: Meeting) => void;
}

export const WeeklyCalendarGrid: React.FC<WeeklyCalendarGridProps> = ({
  weekDate = dhakaDateKey(new Date()),
  visibleMeetings,
  onBookSlot,
  onSelectMeetingForOutcome,
}) => {
  const WEEK_DAYS = weekDays(weekDate);
  return (
    <Card noPadding className="overflow-x-auto">
      <div className="min-w-[850px]">
        <div className="grid grid-cols-6 border-b border-[#DCE1EE] bg-[#F6F7FC] text-xs font-bold text-[#18213D]">
          <div className="p-3 border-r border-[#DCE1EE] text-[#667085]">
            Time (Asia/Dhaka)
          </div>
          {WEEK_DAYS.map((d) => (
            <div
              key={d.date}
              className={`p-3 border-r border-[#DCE1EE] last:border-r-0 ${
                d.date === dhakaDateKey(new Date()) ? 'text-[#6558DC] bg-[#6558DC]/5' : ''
              }`}
            >
              {d.label}
            </div>
          ))}
        </div>

        <div className="divide-y divide-[#DCE1EE] text-xs">
          {TIME_SLOTS.map((slot) => {
            const slotHourPrefix = slot.slice(0, 2);
            return (
              <div key={slot} className="grid grid-cols-6 min-h-[76px]">
                <div className="p-3 border-r border-[#DCE1EE] font-mono text-[11px] text-[#667085] bg-[#F6F7FC]/40">
                  {slot}
                </div>
                {WEEK_DAYS.map((day) => {
                  const cellMeetings = visibleMeetings.filter(
                    (m) =>
                      m.date === day.date &&
                      m.startTime.slice(0, 2) === slotHourPrefix
                  );
                  return (
                    <div
                      key={`${day.date}-${slot}`}
                      onClick={() => {
                        if (cellMeetings.length === 0) {
                          onBookSlot(day.date, slot);
                        }
                      }}
                      className="p-1.5 border-r border-[#DCE1EE] last:border-r-0 hover:bg-[#F6F7FC] transition-colors cursor-pointer relative group"
                    >
                      {cellMeetings.map((mtg) => (
                        <div
                          key={mtg.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectMeetingForOutcome(mtg);
                          }}
                          className="p-2 rounded-[4px] bg-[#6558DC]/10 border-l-3 border-[#6558DC] text-[#18213D] space-y-0.5 hover:bg-[#6558DC]/20"
                        >
                          <div className="font-bold text-[11px] leading-tight truncate">
                            {mtg.title}
                          </div>
                          <div className="text-[10px] text-[#667085] truncate">
                            {mtg.companyName} · {mtg.startTime}
                          </div>
                        </div>
                      ))}
                      {cellMeetings.length === 0 && (
                        <span className="opacity-0 group-hover:opacity-100 text-[10px] text-[#6558DC] font-semibold block text-center pt-4">
                          + Book {slot}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};
