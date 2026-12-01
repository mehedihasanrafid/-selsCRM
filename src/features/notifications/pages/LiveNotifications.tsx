import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Notification } from '../../../types';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';

export default function LiveNotifications() {
  const [revision, refresh] = useState(0);
  const [unread, show] = useState(true);
  const [pending, busy] = useState(false);
  const [message, fail] = useState('');
  const { result, error } = useResource<Notification[]>(
    '/notifications',
    revision,
  );
  async function read(id?: string) {
    busy(true);
    fail('');
    try {
      await apiRequest(
        id ? '/notifications/' + id + '/read' : '/notifications/read-all',
        { method: id ? 'PATCH' : 'POST' },
      );
      refresh((n) => n + 1);
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  const visible = result?.data.filter((n) => !unread || !n.read);
  return (
    <>
      <h1>Notifications</h1>
      <section className="panel">
        <div className="heading">
          <label className="check">
            <input
              type="checkbox"
              checked={unread}
              onChange={(e) => show(e.target.checked)}
            />
            Unread only
          </label>
          <button
            disabled={pending || !result?.meta.unreadCount}
            onClick={() => read()}
          >
            Mark all read
          </button>
        </div>
        {message && <p role="alert">{message}</p>}
        {visible ? (
          visible.length ? (
            <ul className="rows">
              {visible.map((n) => (
                <li key={n.id}>
                  <div>
                    <strong>{n.title}</strong>
                    <p>{n.message}</p>
                    {n.link &&
                      /^\/(leads|deals|contacts|companies|my-day|tasks)(\/[\w-]+)?$/.test(
                        n.link,
                      ) && <Link to={n.link}>Open record</Link>}
                  </div>
                  {!n.read && (
                    <button disabled={pending} onClick={() => read(n.id)}>
                      Mark read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No notifications in this view.</p>
          )
        ) : (
          <LoadState error={error} />
        )}
      </section>
    </>
  );
}
