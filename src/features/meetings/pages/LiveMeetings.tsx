import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, List, Plus } from 'lucide-react';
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
import { Modal } from '../../../shared/ui/Modal';

function addOneHour(time24: string) {
  const [hStr, mStr] = time24.split(':');
  const nextH = Math.min(23, (Number(hStr) || 9) + 1);
  return `${String(nextH).padStart(2, '0')}:${mStr || '00'}`;
}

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
  const [slotDate, setSlotDate] = useState(today);
  const [slotStart, setSlotStart] = useState('10:00');
  const [slotEnd, setSlotEnd] = useState('11:00');
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [notice, setNotice] = useState('');
  const [error, fail] = useState('');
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
    setSlotDate(
      dateVal ||
        (week <= today && today <= shiftDate(week, 6) ? today : week),
    );
    setSlotStart(start24);
    setSlotEnd(addOneHour(start24));
    fail('');
    setCreateOpen(true);
  }

  async function submit(e: FormEvent<HTMLFormElement>, record?: string) {
    e.preventDefault();
    saving(true);
    fail('');
    setNotice('');
    try {
      await apiRequest(
        record ? '/meetings/' + encodeURIComponent(record) + '/outcome' : '/meetings',
        {
          method: 'POST',
          body: Object.fromEntries(new FormData(e.currentTarget)),
        },
      );
      setCreateOpen(false);
      setSelectedMeeting(null);
      setNotice(record ? 'Saved meeting outcome.' : 'Scheduled meeting.');
      refresh((n) => n + 1);
    } catch (err) {
      fail(errorMessage(err));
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
      {error && (
        <p role="alert" className="problem">
          {error}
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
            fail('');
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
                        fail('');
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

      {/* Schedule Meeting Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule meeting"
        description="Persists to MySQL in Asia/Dhaka business time."
      >
        <form onSubmit={(e) => submit(e)} style={{ display: 'grid', gap: 12 }}>
          <div className="form-grid">
            <label>
              Meeting title *
              <input name="title" required placeholder="e.g. ERP Demo Session" />
            </label>
            <label>
              Company *
              <input name="companyName" required placeholder="Customer company" />
            </label>
            <label>
              Attendee *
              <input name="attendeeName" required placeholder="Contact name" />
            </label>
            <label>
              Location *
              <input
                name="location"
                required
                defaultValue="Client Office, Dhaka / Google Meet"
              />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Date *
              <input
                type="date"
                name="date"
                defaultValue={slotDate}
                key={slotDate}
                required
              />
            </label>
            <label>
              Start (Dhaka) *
              <input
                type="time"
                name="startTime"
                defaultValue={slotStart}
                key={slotStart}
                required
              />
            </label>
            <label>
              End (Dhaka) *
              <input
                type="time"
                name="endTime"
                defaultValue={slotEnd}
                key={slotEnd}
                required
              />
            </label>
          </div>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save meeting'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Meeting Detail / Log Outcome Modal */}
      <Modal
        isOpen={Boolean(selectedMeeting)}
        onClose={() => setSelectedMeeting(null)}
        title={selectedMeeting?.title || 'Meeting details'}
        description={
          selectedMeeting
            ? `${selectedMeeting.date} · ${selectedMeeting.startTime} – ${selectedMeeting.endTime} · ${selectedMeeting.companyName}`
            : ''
        }
      >
        {selectedMeeting && (
          <div style={{ display: 'grid', gap: 12 }}>
            <dl>
              <div>
                <dt>Attendee</dt>
                <dd>{selectedMeeting.attendeeName}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{selectedMeeting.location}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selectedMeeting.status}</dd>
              </div>
            </dl>
            {selectedMeeting.outcome ? (
              <p className="notice">Outcome: {selectedMeeting.outcome}</p>
            ) : (
              <form
                onSubmit={(e) => submit(e, selectedMeeting.id)}
                style={{ display: 'grid', gap: 12 }}
              >
                <label>
                  Meeting outcome *
                  <textarea
                    name="outcome"
                    rows={3}
                    required
                    placeholder="Record key takeaways and next steps…"
                  />
                </label>
                <div className="actions" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedMeeting(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="primary" disabled={busy}>
                    {busy ? 'Saving…' : 'Save outcome'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
