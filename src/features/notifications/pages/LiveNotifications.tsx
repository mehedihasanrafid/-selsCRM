import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Notification } from '../../../types';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import {
  emitNotificationsChanged,
  formatDhakaDateTime,
  NOTIFICATIONS_CHANGED_EVENT,
  NotificationTypeIcon,
  safeNotificationLink,
} from '../components/LiveNotificationBell';

type CategoryFilter = 'all' | 'unread' | 'assignment' | 'reminder' | 'mention';

const TYPE_LABELS: Record<Notification['type'], string> = {
  assignment: 'Assignment',
  reminder: '30m Reminder',
  mention: '@Mention',
  system: 'System',
};

export default function LiveNotifications() {
  const [revision, refresh] = useState(0);
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [pending, busy] = useState(false);
  const [message, fail] = useState('');
  const { result, error } = useResource<Notification[]>(
    '/notifications',
    revision,
  );

  useEffect(() => {
    const onChanged = () => refresh((n) => n + 1);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
    return () =>
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
  }, []);

  async function read(id?: string) {
    busy(true);
    fail('');
    try {
      await apiRequest(
        id
          ? '/notifications/' + encodeURIComponent(id) + '/read'
          : '/notifications/read-all',
        { method: id ? 'PATCH' : 'POST' },
      );
      refresh((n) => n + 1);
      emitNotificationsChanged();
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }

  const all = result?.data || [];
  const unreadCount = all.filter((n) => !n.read).length;
  const visible = all.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.read;
    return n.type === filter;
  });

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: `All (${all.length})` },
    { id: 'unread', label: `Unread (${unreadCount})` },
    {
      id: 'assignment',
      label: `Assignments (${all.filter((n) => n.type === 'assignment').length})`,
    },
    {
      id: 'reminder',
      label: `30m Reminders (${all.filter((n) => n.type === 'reminder').length})`,
    },
    {
      id: 'mention',
      label: `@Mentions (${all.filter((n) => n.type === 'mention').length})`,
    },
  ];

  return (
    <>
      <div className="heading">
        <div>
          <h1>Notifications</h1>
          <p className="subtle" style={{ margin: '-10px 0 0' }}>
            30-minute task reminders, lead &amp; deal assignments, and
            @mentions.
          </p>
        </div>
        <button
          type="button"
          disabled={pending || !unreadCount}
          onClick={() => read()}
        >
          Mark all read ({unreadCount})
        </button>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div className="tabs" role="tablist" aria-label="Filter notifications">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={filter === tab.id ? 'active' : ''}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {message && (
          <p role="alert" className="problem">
            {message}
          </p>
        )}

        {!result ? (
          <LoadState error={error} />
        ) : visible.length ? (
          <ul className="rows">
            {visible.map((n) => {
              const href = safeNotificationLink(n.link);
              return (
                <li key={n.id}>
                  <div>
                    <div className="actions" style={{ gap: 8 }}>
                      <span
                        className={
                          'pill ' +
                          (n.type === 'mention'
                            ? 'info'
                            : n.type === 'reminder'
                              ? 'success'
                              : '')
                        }
                      >
                        <NotificationTypeIcon type={n.type} />
                        {TYPE_LABELS[n.type] || n.type}
                      </span>
                      <strong>{n.title}</strong>
                      {!n.read && <span className="pill info">Unread</span>}
                    </div>
                    <p>{n.message}</p>
                    <div className="actions" style={{ gap: 12 }}>
                      <span className="subtle" style={{ fontSize: 12 }}>
                        {formatDhakaDateTime(n.timestamp)}
                      </span>
                      {href && (
                        <Link
                          to={href}
                          onClick={() => {
                            if (!n.read) read(n.id);
                          }}
                        >
                          Open record →
                        </Link>
                      )}
                    </div>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => read(n.id)}
                    >
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="subtle">No notifications in this category.</p>
        )}
      </section>
    </>
  );
}
