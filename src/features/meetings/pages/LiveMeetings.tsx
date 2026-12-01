import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  Clock,
  List,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { Meeting } from '../../../types';
import {
  dhakaDateKey,
  shiftDate,
  formatDateKey,
  isDateKey,
  clockTime,
} from '../../../shared/utils/dates';
import { apiRequest } from '../../../services/api/apiClient';
import {
  LoadState,
  errorMessage,
  useResource,
} from '../../../app/live/resource';
import { WeeklyCalendarGrid } from '../components/WeeklyCalendarGrid';
import { Badge, Button, Modal, TextInput } from '../../../shared/ui';

function addMinutes(time24: string, mins: number) {
  const [hStr, mStr] = time24.split(':');
  const total = Math.min(23 * 60 + 55, (Number(hStr) || 9) * 60 + (Number(mStr) || 0) + mins);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const LOCATION_PRESETS = [
  'Google Meet',
  'Zoom Call',
  'Client Office, Gulshan 2',
  'SalesDesk HQ, Banani',
];

const DURATION_PRESETS = [
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '1 hr', minutes: 60 },
  { label: '1.5 hr', minutes: 90 },
];

export default function LiveMeetings() {
  const [params, set] = useSearchParams();
  const today = dhakaDateKey(new Date());
  const defaultWeek = shiftDate(
    today,
    -new Date(today + 'T00:00Z').getUTCDay(),
  );
  const selected = params.get('week') || '';
  const week = isDateKey(selected) ? selected : defaultWeek;

  const [view, setView] = useState<'calendar' | 'agenda'>('calendar');
  const [revision, refresh] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  // Schedule meeting form state
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [attendeeName, setAttendeeName] = useState('');
  const [location, setLocation] = useState('Google Meet');
  const [slotDate, setSlotDate] = useState(today);
  const [slotStart, setSlotStart] = useState('10:00');
  const [slotEnd, setSlotEnd] = useState('11:00');

  // Outcome modal state
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [outcomeText, setOutcomeText] = useState('');

  const [notice, setNotice] = useState('');
  const [modalError, setModalError] = useState('');
  const [busy, saving] = useState(false);

  const { result, error: loadError } = useResource<Meeting[]>(
    '/meetings?from=' +
      encodeURIComponent(week) +
      '&to=' +
      encodeURIComponent(shiftDate(week, 6)),
    revision,
  );

  function openNewMeeting(dateVal?: string, timeSlot?: string) {
    const start24 = timeSlot ? clockTime(timeSlot) : '10:00';
    setTitle('');
    setCompanyName('');
    setAttendeeName('');
    setLocation('Google Meet');
    setSlotDate(
      dateVal ||
        (week <= today && today <= shiftDate(week, 6) ? today : week),
    );
    setSlotStart(start24);
    setSlotEnd(addMinutes(start24, 60));
    setModalError('');
    setCreateOpen(true);
  }

  async function handleCreateMeeting(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (slotEnd <= slotStart) {
      setModalError('End time must be after start time.');
      return;
    }
    saving(true);
    setModalError('');
    setNotice('');
    try {
      await apiRequest('/meetings', {
        method: 'POST',
        body: {
          title: title.trim(),
          companyName: companyName.trim(),
          attendeeName: attendeeName.trim(),
          location: location.trim(),
          date: slotDate,
          startTime: slotStart,
          endTime: slotEnd,
        },
      });
      setCreateOpen(false);
      setNotice(`Scheduled "${title.trim()}" on ${slotDate} (${slotStart} – ${slotEnd}).`);
      refresh((n) => n + 1);
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      saving(false);
    }
  }

  async function handleLogOutcome(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedMeeting) return;
    saving(true);
    setModalError('');
    setNotice('');
    try {
      await apiRequest(
        '/meetings/' + encodeURIComponent(selectedMeeting.id) + '/outcome',
        {
          method: 'POST',
          body: { outcome: outcomeText.trim() },
        },
      );
      setSelectedMeeting(null);
      setOutcomeText('');
      setNotice('Saved meeting outcome.');
      refresh((n) => n + 1);
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      saving(false);
    }
  }

  return (
    <>
      <div className="heading">
        <div>
          <h1>Meetings & interactive calendar</h1>
          <p className="subtle" style={{ margin: '-10px 0 0' }}>
            Click any empty time slot to schedule, or click a meeting to log its
            outcome.
          </p>
        </div>
        <div className="actions">
          <div className="tabs" role="tablist" aria-label="Meetings view">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'calendar'}
              className={view === 'calendar' ? 'active' : ''}
              onClick={() => setView('calendar')}
            >
              <CalendarDays size={15} /> Weekly grid
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'agenda'}
              className={view === 'agenda' ? 'active' : ''}
              onClick={() => setView('agenda')}
            >
              <List size={15} /> Agenda list
            </button>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => openNewMeeting()}
            style={{ gap: 6 }}
          >
            <Plus size={15} /> Schedule meeting
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}

      {!result ? (
        <section className="panel">
          <LoadState error={loadError} />
        </section>
      ) : view === 'calendar' ? (
        <WeeklyCalendarGrid
          visibleMeetings={result.data}
          week={week}
          onWeekChange={(nextWeek) =>
            set(nextWeek === defaultWeek ? {} : { week: nextWeek })
          }
          onBookSlot={(dateVal, slotTime) => openNewMeeting(dateVal, slotTime)}
          onSelectMeetingForOutcome={(mtg) => {
            setModalError('');
            setOutcomeText(mtg.outcome || '');
            setSelectedMeeting(mtg);
          }}
        />
      ) : (
        <section className="panel">
          <div className="heading">
            <h2>
              {formatDateKey(week)} – {formatDateKey(shiftDate(week, 6))}
            </h2>
            <div className="actions">
              <button
                type="button"
                onClick={() => set({ week: shiftDate(week, -7) })}
              >
                Previous week
              </button>
              <button type="button" onClick={() => set({})}>
                This week
              </button>
              <button
                type="button"
                onClick={() => set({ week: shiftDate(week, 7) })}
              >
                Next week
              </button>
            </div>
          </div>
          {result.data.length ? (
            <ul className="rows">
              {result.data.map((m) => (
                <li key={m.id}>
                  <div>
                    <div className="actions" style={{ gap: 8 }}>
                      <strong>{m.title}</strong>
                      <span
                        className={
                          'pill ' +
                          (m.status === 'completed' ? 'success' : 'info')
                        }
                      >
                        {m.status}
                      </span>
                    </div>
                    <p>
                      {m.date} · {m.startTime} – {m.endTime} · {m.companyName} (
                      {m.attendeeName}) · {m.location}
                    </p>
                    {m.outcome && <p>Outcome: {m.outcome}</p>}
                  </div>
                  {m.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalError('');
                        setOutcomeText('');
                        setSelectedMeeting(m);
                      }}
                    >
                      Log outcome
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="subtle">No meetings this week.</p>
          )}
        </section>
      )}

      {/* Polished Schedule Meeting Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Client Meeting"
        description="Book a client call, site visit, or product demo in Bangladesh Standard Time (Asia/Dhaka)."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateMeeting} className="space-y-4">
          <TextInput
            label="Meeting Title *"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. ERP Product Demo & Commercial Scoping"
            required
            autoFocus
          />

          {/* Date, Time & Quick Duration Block */}
          <div className="p-3.5 rounded-[6px] bg-[#F6F7FC] dark:bg-slate-800/60 border border-[#DCE1EE] dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18213D] dark:text-slate-100">
                <Clock className="w-3.5 h-3.5 text-[#6558DC]" />
                Date &amp; Time (Asia/Dhaka)
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#667085] dark:text-slate-300">
                  Duration:
                </span>
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setSlotEnd(addMinutes(slotStart, preset.minutes))
                    }
                    className="px-2 py-0.5 text-[11px] font-semibold rounded border border-[#DCE1EE] dark:border-slate-600 bg-white dark:bg-slate-800 text-[#18213D] dark:text-slate-200 hover:border-[#6558DC] hover:text-[#6558DC] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <TextInput
                label="Date *"
                name="date"
                type="date"
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                required
              />
              <TextInput
                label="Start Time *"
                name="startTime"
                type="time"
                value={slotStart}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setSlotStart(nextStart);
                  if (slotEnd <= nextStart) {
                    setSlotEnd(addMinutes(nextStart, 60));
                  }
                }}
                required
              />
              <TextInput
                label="End Time *"
                name="endTime"
                type="time"
                value={slotEnd}
                onChange={(e) => setSlotEnd(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Client & Attendee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Company *"
              name="companyName"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Apex Textile Mills Ltd."
              required
            />
            <TextInput
              label="Client Attendee *"
              name="attendeeName"
              value={attendeeName}
              onChange={(e) => setAttendeeName(e.target.value)}
              placeholder="e.g. Tanvir Hasan"
              required
            />
          </div>

          {/* Location + Quick Presets */}
          <div className="space-y-2">
            <TextInput
              label="Location or Meeting Link *"
              name="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Google Meet URL or office address"
              required
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-[#667085] dark:text-slate-300">
                <MapPin className="w-3 h-3" /> Quick fill:
              </span>
              {LOCATION_PRESETS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocation(loc)}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    location === loc
                      ? 'bg-[#EEF2FF] border-[#6558DC] text-[#5141BA] dark:bg-indigo-950/60 dark:text-indigo-200'
                      : 'bg-white dark:bg-slate-800 border-[#DCE1EE] dark:border-slate-600 text-[#667085] dark:text-slate-300 hover:border-[#6558DC]'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {modalError && (
            <div
              role="alert"
              className="p-3 rounded-[5px] bg-[#FEF2F2] dark:bg-red-950/50 border border-[#FECACA] dark:border-red-800 text-xs font-medium text-[#B91C1C] dark:text-red-200"
            >
              {modalError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#DCE1EE] dark:border-slate-700">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={busy}
              icon={<CalendarDays className="w-4 h-4" />}
            >
              {busy ? 'Scheduling…' : 'Schedule Meeting'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Polished Meeting Detail / Log Outcome Modal */}
      <Modal
        isOpen={Boolean(selectedMeeting)}
        onClose={() => setSelectedMeeting(null)}
        title={selectedMeeting?.title || 'Meeting Details'}
        description={
          selectedMeeting
            ? `${selectedMeeting.date} · ${selectedMeeting.startTime} – ${selectedMeeting.endTime} (Asia/Dhaka)`
            : ''
        }
        maxWidth="md"
      >
        {selectedMeeting && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-[6px] bg-[#F6F7FC] dark:bg-slate-800/60 border border-[#DCE1EE] dark:border-slate-700 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#18213D] dark:text-slate-100">
                  <Building2 className="w-3.5 h-3.5 text-[#6558DC]" />
                  {selectedMeeting.companyName}
                </span>
                <Badge
                  variant={
                    selectedMeeting.status === 'completed' ? 'success' : 'info'
                  }
                  size="sm"
                >
                  {selectedMeeting.status}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#667085] dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {selectedMeeting.attendeeName}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedMeeting.location}
                </span>
              </div>
            </div>

            {selectedMeeting.outcome ? (
              <div className="space-y-3">
                <div className="p-3 rounded-[5px] bg-[#ECFDF3] dark:bg-emerald-950/40 border border-[#BBF7D0] dark:border-emerald-800 text-xs text-[#15803D] dark:text-emerald-200">
                  <div className="font-bold mb-1">Recorded Outcome</div>
                  <div>{selectedMeeting.outcome}</div>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedMeeting(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLogOutcome} className="space-y-3">
                <div>
                  <label
                    htmlFor="meeting-outcome-notes"
                    className="block text-xs font-semibold text-[#18213D] dark:text-slate-100 mb-1.5"
                  >
                    Meeting Outcome &amp; Next Steps *
                  </label>
                  <textarea
                    id="meeting-outcome-notes"
                    rows={4}
                    required
                    value={outcomeText}
                    onChange={(e) => setOutcomeText(e.target.value)}
                    placeholder="Record client decisions, objections, and agreed next action items…"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-[#DCE1EE] dark:border-slate-700 rounded-[5px] text-[#18213D] dark:text-slate-100 focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC]"
                  />
                </div>

                {modalError && (
                  <div
                    role="alert"
                    className="p-3 rounded-[5px] bg-[#FEF2F2] dark:bg-red-950/50 border border-[#FECACA] dark:border-red-800 text-xs font-medium text-[#B91C1C] dark:text-red-200"
                  >
                    {modalError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#DCE1EE] dark:border-slate-700">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedMeeting(null)}
                    disabled={busy}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={busy}>
                    {busy ? 'Saving…' : 'Save Outcome'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
