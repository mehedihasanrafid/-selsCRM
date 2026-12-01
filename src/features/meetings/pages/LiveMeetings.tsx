import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Meeting } from '../../../types';
import {
  dhakaDateKey,
  shiftDate,
  formatDateKey,
  isDateKey,
} from '../../../shared/utils/dates';
import { apiRequest } from '../../../services/api/apiClient';
import {
  LoadState,
  errorMessage,
  useResource,
} from '../../../app/live/resource';

export default function LiveMeetings() {
  const [params, set] = useSearchParams();
  const today = dhakaDateKey(new Date());
  const selected = params.get('week') || '';
  const week = isDateKey(selected)
    ? selected
    : shiftDate(today, -new Date(today + 'T00:00Z').getUTCDay());
  const [revision, refresh] = useState(0);
  const [creating, create] = useState(false);
  const [outcome, select] = useState('');
  const [error, fail] = useState('');
  const [busy, saving] = useState(false);
  const { result, error: loadError } = useResource<Meeting[]>(
    '/meetings?from=' +
      encodeURIComponent(week) +
      '&to=' +
      encodeURIComponent(shiftDate(week, 6)),
    revision,
  );
  async function submit(e: FormEvent<HTMLFormElement>, record?: string) {
    e.preventDefault();
    saving(true);
    fail('');
    try {
      await apiRequest(
        record ? '/meetings/' + record + '/outcome' : '/meetings',
        {
          method: 'POST',
          body: Object.fromEntries(new FormData(e.currentTarget)),
        },
      );
      create(false);
      select('');
      refresh((n) => n + 1);
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      saving(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h1>Meetings</h1>
        <button onClick={() => create(!creating)}>
          {creating ? 'Cancel' : 'Schedule meeting'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {creating && (
        <form className="panel editor" onSubmit={submit}>
          <fieldset disabled={busy}>
            <h2>Schedule meeting</h2>
            <div className="form-grid">
              {Object.entries({
                title: 'Meeting title',
                companyName: 'Company',
                attendeeName: 'Attendee',
                location: 'Location',
              }).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input name={key} required />
                </label>
              ))}
              <label>
                Date
                <input
                  type="date"
                  name="date"
                  defaultValue={
                    week <= today && today <= shiftDate(week, 6) ? today : week
                  }
                  required
                />
              </label>
              <label>
                Start in Dhaka
                <input type="time" name="startTime" required />
              </label>
              <label>
                End in Dhaka
                <input type="time" name="endTime" required />
              </label>
            </div>
            <button className="primary">Save meeting</button>
          </fieldset>
        </form>
      )}
      <section className="panel">
        <div className="heading">
          <h2>
            {formatDateKey(week)} – {formatDateKey(shiftDate(week, 6))}
          </h2>
          <div className="actions">
            <button onClick={() => set({ week: shiftDate(week, -7) })}>
              Previous week
            </button>
            <button onClick={() => set({})}>This week</button>
            <button onClick={() => set({ week: shiftDate(week, 7) })}>
              Next week
            </button>
          </div>
        </div>
        {result ? (
          result.data.length ? (
            <ul className="rows">
              {result.data.map((m) => (
                <li key={m.id}>
                  <div>
                    <strong>{m.title}</strong>
                    <p>
                      {m.date} · {m.startTime} – {m.endTime} · {m.companyName}
                    </p>
                    {m.outcome && <p>{m.outcome}</p>}
                  </div>
                  {m.status === 'scheduled' && (
                    <button
                      onClick={() => select(outcome === m.id ? '' : m.id)}
                    >
                      Log outcome
                    </button>
                  )}
                  {outcome === m.id && (
                    <form onSubmit={(e) => submit(e, m.id)}>
                      <label>
                        Meeting outcome
                        <textarea name="outcome" required />
                      </label>
                      <button disabled={busy}>Save outcome</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No meetings this week.</p>
          )
        ) : (
          <LoadState error={loadError} />
        )}
      </section>
    </>
  );
}
