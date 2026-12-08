import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { apiRequest } from '../../../services/api/apiClient';
import { dhakaDateKey } from '../../../shared/utils/dates';
import { Task, Meeting } from '../../../types';

export function TaskRow({ task, refresh }: { task: Task; refresh: () => void }) {
  const [editing, edit] = useState(false);
  const [pending, busy] = useState(false);
  const [error, fail] = useState('');
  async function save(body: object) {
    busy(true);
    fail('');
    try {
      await apiRequest('/tasks/' + task.id, { method: 'PATCH', body });
      refresh();
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  function reschedule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save(Object.fromEntries(new FormData(e.currentTarget)));
  }
  return (
    <li>
      <div>
        <strong>{task.title}</strong>
        <p>
          {task.dueDate} · {task.dueTime} · {task.assigneeName}
        </p>
      </div>
      <div className="actions">
        <button
          disabled={pending}
          onClick={() =>
            save({
              status: task.status === 'completed' ? 'pending' : 'completed',
            })
          }
        >
          {task.status === 'completed' ? 'Reopen' : 'Complete'}
        </button>
        <button disabled={pending} onClick={() => edit(!editing)}>
          {editing ? 'Cancel' : 'Reschedule'}
        </button>
      </div>
      {editing && (
        <form className="actions" onSubmit={reschedule}>
          <label>
            Due date
            <input
              type="date"
              name="dueDate"
              defaultValue={task.dueDate}
              required
            />
          </label>
          <label>
            Time in Dhaka
            <input
              type="time"
              name="dueTime"
              defaultValue={task.dueTime.slice(0, 5)}
              required
            />
          </label>
          <button disabled={pending}>Save deadline</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </li>
  );
}
export default function LiveDay() {
  const [params, set] = useSearchParams();
  const [revision, refresh] = useState(0);
  const date = params.get('date') || dhakaDateKey(new Date());
  const { result, error } = useResource<{
    tasksForDate: Task[];
    overdueTasks: Task[];
    meetingsForDate: Meeting[];
  }>('/my-day?date=' + encodeURIComponent(date), revision);
  return (
    <>
      <div className="heading">
        <h1>My Day</h1>
        <label>
          Agenda date · Dhaka
          <input
            type="date"
            value={date}
            onChange={(e) => set({ date: e.target.value })}
          />
        </label>
      </div>
      {!result ? (
        <LoadState error={error} />
      ) : (
        <>
          {[
            ['Overdue now', result.data.overdueTasks],
            ['Scheduled tasks', result.data.tasksForDate],
          ].map(([title, tasks]) => (
            <section className="panel" key={String(title)}>
              <h2>{String(title)}</h2>
              {(tasks as Task[]).length ? (
                <ul className="rows">
                  {(tasks as Task[]).map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      refresh={() => refresh((n) => n + 1)}
                    />
                  ))}
                </ul>
              ) : (
                <p>No tasks in this queue.</p>
              )}
            </section>
          ))}
          <section className="panel">
            <h2>Meetings</h2>
            {result.data.meetingsForDate.length ? (
              <ul className="rows">
                {result.data.meetingsForDate.map((m) => (
                  <li key={m.id}>
                    <strong>{m.title}</strong>
                    <span>
                      {m.startTime} – {m.endTime} · {m.location}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No meetings scheduled.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
