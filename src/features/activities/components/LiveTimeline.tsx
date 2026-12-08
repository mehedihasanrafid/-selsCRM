import { FormEvent, useState } from 'react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Activity, User } from '../../../types';
import { dhakaDateKey } from '../../../shared/utils/dates';
import { emitNotificationsChanged } from '../../notifications/components/LiveNotificationBell';

export default function LiveTimeline({
  type,
  id,
}: {
  type: 'lead' | 'deal' | 'contact' | 'company';
  id: string;
}) {
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState('');
  const [details, setDetails] = useState('');
  const [saving, busy] = useState(false);
  const [message, feedback] = useState('');
  const assignees = useResource<User[]>('/lookups/assignees', 0);
  const events = useResource<Activity[]>(
    '/activities?entityType=' +
      type +
      '&entityId=' +
      encodeURIComponent(id) +
      '&pageSize=10&page=' +
      page,
    revision,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    feedback('');
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const task = mode === 'task';
      await apiRequest(task ? '/tasks' : '/activities', {
        method: 'POST',
        body: {
          ...fields,
          type: task ? 'follow-up' : mode,
          relatedRecord: { type, id },
        },
      });
      setMode('');
      setDetails('');
      setPage(1);
      setRevision((n) => n + 1);
      emitNotificationsChanged();
      feedback(task ? 'Follow-up scheduled.' : 'Activity recorded.');
    } catch (e) {
      feedback(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Activity and follow-up</h2>
      <div className="actions">
        <label>
          Log work
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              feedback('');
            }}
          >
            <option value="">Choose action</option>
            <option value="note">Add note</option>
            <option value="call">Log call</option>
            <option value="email">Log email</option>
            <option value="task">Schedule follow-up</option>
          </select>
        </label>
      </div>
      {mode && (
        <form onSubmit={submit} className="editor">
          <fieldset disabled={saving}>
            {mode === 'task' ? (
              <>
                <label>
                  Follow-up title
                  <input name="title" required />
                </label>
                <div className="form-grid">
                  <label>
                    Due date
                    <input
                      type="date"
                      name="dueDate"
                      defaultValue={dhakaDateKey(new Date())}
                      required
                    />
                  </label>
                  <label>
                    Time in Dhaka
                    <input type="time" name="dueTime" required />
                  </label>
                </div>
              </>
            ) : (
              <>
                <label>
                  Details
                  <textarea
                    name="description"
                    required
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                  />
                </label>
                {assignees.result && assignees.result.data.length > 0 && (
                  <div
                    className="bar"
                    style={{ gap: 6, marginTop: 4, flexWrap: 'wrap' }}
                  >
                    <span className="subtle" style={{ fontSize: 12 }}>
                      Mention teammate:
                    </span>
                    {assignees.result.data.slice(0, 8).map((u) => {
                      const handle = u.email.split('@')[0];
                      return (
                        <button
                          key={u.id}
                          type="button"
                          title={`${u.name} (${u.email})`}
                          style={{
                            minHeight: 26,
                            padding: '2px 8px',
                            fontSize: 12,
                          }}
                          onClick={() =>
                            setDetails((prev) =>
                              !prev.trim()
                                ? '@' + handle + ' '
                                : prev.endsWith(' ')
                                  ? prev + '@' + handle + ' '
                                  : prev + ' @' + handle + ' ',
                            )
                          }
                        >
                          @{handle}
                        </button>
                      );
                    })}
                  </div>
                )}
                {mode === 'call' && (
                  <label>
                    Call outcome
                    <input name="callOutcome" required />
                  </label>
                )}
              </>
            )}
            <button className="primary">
              {saving
                ? 'Saving…'
                : mode === 'task'
                  ? 'Schedule follow-up'
                  : 'Save activity'}
            </button>
          </fieldset>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      {events.result ? (
        <>
          <ul className="rows">
            {events.result.data.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>{a.title}</strong>
                  <p>{a.description}</p>
                  <span>
                    {a.actorName} ·{' '}
                    {new Date(a.timestamp).toLocaleString('en-GB', {
                      timeZone: 'Asia/Dhaka',
                    })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {!events.result.data.length && <p>No recorded activity.</p>}
          {events.result.meta.totalPages > 1 && (
            <div className="pager">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous activity
              </button>
              <button
                disabled={page >= events.result.meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next activity
              </button>
            </div>
          )}
        </>
      ) : (
        <LoadState error={events.error} />
      )}
    </section>
  );
}
