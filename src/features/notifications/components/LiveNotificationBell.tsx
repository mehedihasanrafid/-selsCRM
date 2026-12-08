import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AtSign, Bell, BriefcaseBusiness, Clock, X } from 'lucide-react';
import { Notification } from '../../../types';
import { apiRequest } from '../../../services/api/apiClient';
import { errorMessage } from '../../../app/live/resource';

export const NOTIFICATIONS_CHANGED_EVENT = 'salesdesk-notifications-changed';

export function emitNotificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

export function safeNotificationLink(link?: string): string | null {
  if (!link) return null;
  return /^\/(leads|deals|contacts|companies|my-day|tasks|notifications)(\/[\w-]+)?$/.test(
    link,
  )
    ? link
    : null;
}

export function formatDhakaDateTime(ts: string): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return ts;
  return date.toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationTypeIcon({ type }: { type: Notification['type'] }) {
  if (type === 'mention') return <AtSign size={15} aria-hidden="true" />;
  if (type === 'reminder') return <Clock size={15} aria-hidden="true" />;
  if (type === 'assignment')
    return <BriefcaseBusiness size={15} aria-hidden="true" />;
  return <Bell size={15} aria-hidden="true" />;
}

/**
 * Live topbar notification bell with scoped unread polling, quick dropdown,
 * mark-read synchronization, and keyboard/outside-click dismissal.
 */
export default function LiveNotificationBell() {
  const navigate = useNavigate();
  const location = useLocation();
  const wrapRef = useRef<HTMLDivElement>(null);
  const initializedCountRef = useRef(false);
  const prevUnreadCountRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<Notification[]>([]);
  const [toast, setToast] = useState<Notification | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const showLiveToast = useCallback((latest: Notification) => {
    setToast(latest);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 6000);
  }, []);

  const syncUnreadCount = useCallback(
    async (nextCount: number, signal?: AbortSignal) => {
      const prevCount = prevUnreadCountRef.current;
      const initialized = initializedCountRef.current;
      initializedCountRef.current = true;
      prevUnreadCountRef.current = nextCount;
      setUnreadCount(nextCount);

      if (initialized && nextCount > prevCount) {
        try {
          const latestRes = await apiRequest<Notification[]>(
            '/notifications',
            { signal },
          );
          if (signal?.aborted) return;
          const list = latestRes.data || [];
          setItems(list);
          const newest = list.find((n) => !n.read) || list[0];
          if (newest) {
            showLiveToast(newest);
          }
        } catch {
          // Ignore transient toast preview errors.
        }
      }
    },
    [showLiveToast],
  );

  const fetchUnreadCount = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await apiRequest<{ unreadCount: number }>(
          '/notifications/unread-count',
          { signal },
        );
        if (!signal?.aborted) {
          await syncUnreadCount(Number(res.data?.unreadCount || 0), signal);
        }
      } catch {
        // Ignore transient poll errors; full page surfaces actionable errors.
      }
    },
    [syncUnreadCount],
  );

  const fetchNotifications = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const res = await apiRequest<Notification[]>('/notifications');
      setItems(res.data || []);
      if (res.meta?.unreadCount !== undefined) {
        const nextCount = Number(res.meta.unreadCount);
        initializedCountRef.current = true;
        prevUnreadCountRef.current = nextCount;
        setUnreadCount(nextCount);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchUnreadCount(controller.signal);

    const onChanged = () => {
      fetchUnreadCount();
      if (open) fetchNotifications();
    };
    const onFocus = () => {
      if (!document.hidden) fetchUnreadCount();
    };
    const interval = window.setInterval(() => {
      if (!document.hidden) fetchUnreadCount();
    }, 30_000);

    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      controller.abort();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      window.clearInterval(interval);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [fetchUnreadCount, fetchNotifications, open, location.pathname]);

  useEffect(() => {
    if (!open) return;
    fetchNotifications();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open, fetchNotifications]);

  async function markReadAndOpen(item: Notification) {
    const target = safeNotificationLink(item.link);
    setOpen(false);
    setToast(null);
    if (!item.read) {
      try {
        await apiRequest(
          '/notifications/' + encodeURIComponent(item.id) + '/read',
          { method: 'PATCH' },
        );
        emitNotificationsChanged();
      } catch {
        // Navigate cleanly even if optimistic read failed.
      }
    }
    if (target) navigate(target);
  }

  async function markAllRead() {
    setBusy(true);
    setError('');
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      prevUnreadCountRef.current = 0;
      setUnreadCount(0);
      setToast(null);
      emitNotificationsChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="notif-bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className="notif-bell-btn"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          className="notif-popover"
          role="dialog"
          aria-label="Recent notifications"
        >
          <div className="notif-popover-head">
            <strong style={{ fontSize: 13 }}>
              Notifications ({unreadCount} unread)
            </strong>
            <button
              type="button"
              disabled={busy || unreadCount === 0}
              onClick={markAllRead}
              style={{ minHeight: 30, padding: '4px 10px', fontSize: 12 }}
            >
              Mark all read
            </button>
          </div>

          {error && (
            <p role="alert" className="problem" style={{ padding: '8px 14px' }}>
              {error}
            </p>
          )}

          <div className="notif-popover-list">
            {loadingList ? (
              <p className="subtle" style={{ padding: '14px' }}>
                Loading notifications…
              </p>
            ) : !items.length ? (
              <p className="subtle" style={{ padding: '14px' }}>
                You are all caught up.
              </p>
            ) : (
              items.slice(0, 12).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={
                    'notif-popover-item' + (!n.read ? ' unread' : '')
                  }
                  onClick={() => markReadAndOpen(n)}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 650,
                        fontSize: 12.5,
                      }}
                    >
                      <NotificationTypeIcon type={n.type} />
                      {n.title}
                    </span>
                    {!n.read && (
                      <span className="pill info" style={{ fontSize: 10 }}>
                        New
                      </span>
                    )}
                  </div>
                  <p
                    className="subtle"
                    style={{ margin: '4px 0', fontSize: 12, lineHeight: 1.35 }}
                  >
                    {n.message}
                  </p>
                  <span className="subtle" style={{ fontSize: 11 }}>
                    {formatDhakaDateTime(n.timestamp)}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="notif-popover-foot">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
              style={{ border: 0, background: 'transparent', minHeight: 30 }}
            >
              Open Notification Center →
            </button>
          </div>
        </section>
      )}

      {toast && (
        <aside
          className="notif-toast"
          role="status"
          aria-live="polite"
          aria-label="New notification"
        >
          <div className="notif-toast-head">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 650,
                fontSize: 13,
              }}
            >
              <NotificationTypeIcon type={toast.type} />
              {toast.title}
            </span>
            <button
              type="button"
              className="notif-toast-close"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <X size={14} />
            </button>
          </div>
          <p className="subtle" style={{ margin: '6px 0 10px', fontSize: 12.5 }}>
            {toast.message}
          </p>
          <div className="notif-toast-actions">
            <button
              type="button"
              onClick={() => markReadAndOpen(toast)}
              style={{ minHeight: 30, padding: '4px 10px', fontSize: 12 }}
            >
              {safeNotificationLink(toast.link) ? 'Open →' : 'Mark read'}
            </button>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                navigate('/notifications');
              }}
              style={{ minHeight: 30, padding: '4px 10px', fontSize: 12 }}
            >
              Notification Center
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
