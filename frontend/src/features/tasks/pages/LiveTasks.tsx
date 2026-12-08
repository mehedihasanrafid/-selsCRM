import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Task, User } from '../../../types';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { apiRequest } from '../../../services/api/apiClient';
import { dhakaDateKey } from '../../../shared/utils/dates';
import { TaskRow } from '../../dashboard/pages/LiveDay';
import { emitNotificationsChanged } from '../../notifications/components/LiveNotificationBell';

export default function LiveTasks() {
  const [params, set] = useSearchParams();
  const filter = params.get('view') || 'overdue';
  const [revision, refresh] = useState(0);
  const [creating, create] = useState(false);
  const [pending, busy] = useState(false);
  const [message, fail] = useState('');
  const today = dhakaDateKey(new Date());
  const assignees = useResource<User[]>('/lookups/assignees', 0);
  const { result, error } = useResource<Task[]>(
    '/tasks?status=' +
      encodeURIComponent(
        ['overdue', 'completed'].includes(filter) ? filter : 'all',
      ),
    revision,
  );
  const tasks = result?.data.filter((t) =>
    filter === 'today'
      ? t.dueDate === today
      : filter === 'upcoming'
        ? t.status === 'pending' && t.dueDate > today
        : true,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    fail('');
    try {
      const raw = Object.fromEntries(new FormData(e.currentTarget));
      const body = { ...raw };
      if (!body.assigneeId) delete body.assigneeId;
      await apiRequest('/tasks', {
        method: 'POST',
        body,
      });
      create(false);
      refresh((n) => n + 1);
      emitNotificationsChanged();
      set({ view: 'all' });
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h1>Tasks</h1>
        <button className="primary" onClick={() => create(!creating)}>
          {creating ? 'Cancel' : 'Create task'}
        </button>
      </div>
      {creating && (
        <form className="panel editor" onSubmit={submit}>
          <fieldset disabled={pending}>
            <label>
              Task title
              <input required name="title" />
            </label>
            <div className="form-grid">
              <label>
                Due date
                <input
                  required
                  type="date"
                  name="dueDate"
                  defaultValue={today}
                />
              </label>
              <label>
                Time in Dhaka
                <input type="time" name="dueTime" required />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue="medium">
                  <option>low</option>
                  <option>medium</option>
                  <option>high</option>
                </select>
              </label>
              {assignees.result && assignees.result.data.length > 0 && (
                <label>
                  Assignee
                  <select name="assigneeId" defaultValue="">
                    <option value="">Myself (default)</option>
                    {assignees.result.data.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {message && <p role="alert">{message}</p>}
            <button className="primary">Save task</button>
          </fieldset>
        </form>
      )}
      <section className="panel">
        <label>
          Show tasks
          <select
            value={filter}
            onChange={(e) => set({ view: e.target.value })}
          >
            {['overdue', 'today', 'upcoming', 'completed', 'all'].map((v) => (
              <option value={v} key={v}>
                {v[0].toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
        </label>
        {tasks ? (
          tasks.length ? (
            <ul className="rows">
              {tasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  refresh={() => refresh((n) => n + 1)}
                />
              ))}
            </ul>
          ) : (
            <p>No tasks in this view.</p>
          )
        ) : (
          <LoadState error={error} />
        )}
      </section>
    </>
  );
}
