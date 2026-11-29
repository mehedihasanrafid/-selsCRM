import {dhakaDateKey, shiftDate} from '../../../shared/utils/dates';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, MapPin, Users } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { WeeklyCalendarGrid } from '../components/WeeklyCalendarGrid';
import {
  ScheduleMeetingModal,
  LogMeetingOutcomeModal,
} from '../components/MeetingModals';

export const MeetingsPage: React.FC = () => {
  const { visibleMeetings, addMeeting, logMeetingOutcome, currentUser } = useCRM();
  const navigate = useNavigate();
  const [weekDate, setWeekDate] = useState(dhakaDateKey(new Date()));
  const [viewMode, setViewMode] = useState<'calendar' | 'agenda'>('calendar');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [outcomeModalId, setOutcomeModalId] = useState<string | null>(null);
  const [outcomeText, setOutcomeText] = useState('');

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dhakaDateKey(new Date()));
  const [startTime, setStartTime] = useState('03:00 PM');
  const [endTime, setEndTime] = useState('04:00 PM');
  const [location, setLocation] = useState('Client Office, Gulshan 2');
  const [attendeeName, setAttendeeName] = useState('');
  const [companyName, setCompanyName] = useState('');

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await addMeeting({
      title,
      date,
      startTime,
      endTime,
      location,
      attendeeName,
      companyName,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      status: 'scheduled',
    })) === false) return;
    setIsAddOpen(false);
    setTitle('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Meetings & Interactive Calendar
            </h1>
            <Badge variant="primary" size="sm">
              D25 · {visibleMeetings.length} Meetings
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Switch between Weekly Time-Slot Calendar Grid and Agenda List. Click any empty calendar
            slot to book a meeting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={()=>setWeekDate(shiftDate(weekDate,-7))}>Previous</Button>
          <Button size="sm" variant="outline" onClick={()=>setWeekDate(dhakaDateKey(new Date()))}>Today</Button>
          <Button size="sm" variant="outline" onClick={()=>setWeekDate(shiftDate(weekDate,7))}>Next</Button>
          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] p-0.5 shadow-2xs">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-[#6558DC] text-white'
                  : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              Weekly Calendar Grid
            </button>
            <button
              onClick={() => setViewMode('agenda')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                viewMode === 'agenda'
                  ? 'bg-[#6558DC] text-white'
                  : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              Agenda List
            </button>
          </div>

          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddOpen(true)}
          >
            Schedule Meeting
          </Button>
        </div>
      </div>

      {/* WEEKLY TIME-SLOT CALENDAR GRID VIEW */}
      {viewMode === 'calendar' && (
        <WeeklyCalendarGrid weekDate={weekDate}
          visibleMeetings={visibleMeetings}
          onBookSlot={(slotDate, slotTime) => {
            setDate(slotDate);
            setStartTime(slotTime);
            setIsAddOpen(true);
          }}
          onSelectMeetingForOutcome={(mtg) => {
            setOutcomeModalId(mtg.id);
            setOutcomeText(mtg.outcome || '');
          }}
        />
      )}

      {/* AGENDA LIST VIEW */}
      {viewMode === 'agenda' && (
        <div className="space-y-3">
          {visibleMeetings.map((m) => (
            <Card
              key={m.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#18213D]">{m.title}</span>
                  <Badge variant={m.status === 'completed' ? 'success' : 'info'}>
                    {m.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[#667085]">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#6558DC]" />
                    {m.date} ({m.startTime} – {m.endTime})
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {m.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {m.attendeeName} ({m.companyName})
                  </span>
                </div>
                {m.outcome && (
                  <div className="p-2 bg-[#ECFDF3] border border-[#BBF7D0] rounded text-[#16A34A] font-medium mt-1">
                    Outcome: {m.outcome}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {m.relatedRecord && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/deals/${m.relatedRecord?.id}`)}
                  >
                    Open Deal
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOutcomeModalId(m.id);
                    setOutcomeText(m.outcome || '');
                  }}
                >
                  Log Outcome
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ScheduleMeetingModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title={title}
        setTitle={setTitle}
        date={date}
        setDate={setDate}
        startTime={startTime}
        setStartTime={setStartTime}
        endTime={endTime}
        setEndTime={setEndTime}
        location={location}
        setLocation={setLocation}
        attendeeName={attendeeName}
        setAttendeeName={setAttendeeName}
        companyName={companyName}
        setCompanyName={setCompanyName}
        onSubmit={handleCreateMeeting}
      />

      <LogMeetingOutcomeModal
        outcomeModalId={outcomeModalId}
        onClose={() => setOutcomeModalId(null)}
        outcomeText={outcomeText}
        setOutcomeText={setOutcomeText}
        onSubmit={async (e) => {
          e.preventDefault();
          if (outcomeModalId) {
            if ((await logMeetingOutcome(outcomeModalId, outcomeText)) === false) return;
            setOutcomeModalId(null);
          }
        }}
      />
    </div>
  );
};
