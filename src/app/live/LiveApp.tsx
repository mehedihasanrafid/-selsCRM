import React, { FormEvent, lazy, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  ListChecks,
  Menu,
  LayoutDashboard,
  Moon,
  Sun,
  Users,
  Building2,
  Contact,
  BarChart3,
  Handshake,
  Bell,
} from 'lucide-react';
import {
  apiRequest,
  ApiClientError,
  setCsrfToken,
} from '../../services/api/apiClient';
import { User } from '../../types';
import { useThemeMode } from '../../layouts/app-shell/hooks/useThemeMode';
import { errorMessage, LoadState } from './resource';

import { Modal } from '../../shared/ui/Modal';
import CommandSearch from './CommandSearch';
const Notifications = lazy(
  () => import('../../features/notifications/pages/LiveNotifications'),
);
const Profile = lazy(() => import('../../features/profile/pages/LiveProfile'));
const Tasks = lazy(() => import('../../features/tasks/pages/LiveTasks'));
const Leads = lazy(() => import('../../features/leads/pages/LiveLeads'));
const Overview = lazy(
  () => import('../../features/dashboard/pages/LiveOverview'),
);
const Day = lazy(() => import('../../features/dashboard/pages/LiveDay'));
const Directory = lazy(() => import('./Directory'));
const Deals = lazy(() => import('../../features/deals/pages/LiveDeals'));
const Meetings = lazy(
  () => import('../../features/meetings/pages/LiveMeetings'),
);
const ImportRecords = lazy(
  () => import('../../features/import-export/pages/LiveImport'),
);
type Session = { user: User; csrfToken: string };
const navigation = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/my-day', label: 'My Day', icon: CalendarDays },
  { path: '/leads', label: 'Leads', icon: Users },
  { path: '/contacts', label: 'Contacts', icon: Contact },
  { path: '/companies', label: 'Companies', icon: Building2 },
  { path: '/deals', label: 'Deals', icon: Handshake },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
  { path: '/tasks', label: 'Tasks', icon: ListChecks },
  { path: '/meetings', label: 'Meetings', icon: CalendarDays },
  { path: '/notifications', label: 'Notifications', icon: Bell },
  { path: '/import', label: 'Imports', icon: BriefcaseBusiness },
];

function Login({ accept }: { accept: (session: Session) => void }) {
  const [visible, show] = useState(false);
  const [pending, busy] = useState(false);
  const [error, fail] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    busy(true);
    fail('');
    try {
      accept(
        (
          await apiRequest<Session>('/auth/login', {
            method: 'POST',
            body: Object.fromEntries(fields),
          })
        ).data,
      );
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <main className="public live">
      <form className="panel login" onSubmit={submit}>
        <Link to="/" className="brand">
          <BriefcaseBusiness /> SalesDesk
        </Link>
        <h1>Sign in</h1>
        <label>
          Work email
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            autoFocus
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            required
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={visible}
            onChange={(e) => show(e.target.checked)}
          />
          Show password
        </label>
        {error && (
          <p role="alert" className="problem">
            {error}
          </p>
        )}
        <button className="primary" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}

function Workspace() {
  const location = useLocation();
  const [user, setUser] = useState<User | null | undefined>();
  const [failure, fail] = useState('');
  const [signingOut, busy] = useState(false);
  const [more, showMore] = useState(false);
  const [collapsed, collapse] = useState(() => {
    try {
      return localStorage.getItem('salesdesk.sidebar') === 'compact';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('salesdesk.sidebar', collapsed ? 'compact' : 'full');
    } catch {}
  }, [collapsed]);
  const { darkMode, toggleDarkMode } = useThemeMode();
  function accept(session: Session) {
    if (!session?.user?.id || !session.csrfToken)
      throw new Error('Invalid session response.');
    setCsrfToken(session.csrfToken);
    setUser(session.user);
    fail('');
  }
  useEffect(() => {
    const controller = new AbortController();
    function clear() {
      setCsrfToken('');
      setUser(null);
      fail('');
    }
    window.addEventListener('salesdesk-session-expired', clear);
    apiRequest<Session>('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) accept(data);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e instanceof ApiClientError && e.statusCode === 401) clear();
        else fail(errorMessage(e));
      });
    return () => {
      controller.abort();
      window.removeEventListener('salesdesk-session-expired', clear);
    };
  }, []);
  async function logout() {
    busy(true);
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
      setCsrfToken('');
      setUser(null);
      fail('');
    } catch (e) {
      if (!(e instanceof ApiClientError && e.statusCode === 401))
        fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  if (location.pathname === '/' || location.pathname === '/landing')
    return (
      <main className="public live">
        <section className="panel login">
          <span className="brand">
            <BriefcaseBusiness /> SalesDesk
          </span>
          <h1>Your sales workspace</h1>
          <p>
            Manage leads, opportunities and daily follow-ups with your team.
          </p>
          <Link className="primary" to={user ? '/dashboard' : '/login'}>
            {user ? 'Open workspace' : 'Sign in'}
          </Link>
        </section>
      </main>
    );
  if (user === undefined)
    return (
      <main className="public live">
        <LoadState error={failure} />
      </main>
    );
  if (!user)
    return location.pathname === '/login' ? (
      <Login accept={accept} />
    ) : (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  if (location.pathname === '/login') {
    const from = location.state?.from;
    return (
      <Navigate
        to={
          typeof from === 'string' &&
          !from.includes('\\') &&
          /^\/(?!\/)/.test(from)
            ? from
            : '/dashboard'
        }
        replace
      />
    );
  }
  return (
    <div
      className={'live workspace' + (collapsed ? ' compact' : '')}
      key={user.id}
    >
      <a href="#content" className="skip">
        Skip to content
      </a>
      <aside className="rail">
        <Link to="/dashboard" className="brand" aria-label="SalesDesk overview">
          <BriefcaseBusiness />
          <span>SalesDesk</span>
        </Link>
        <nav className="desktop-workspace" aria-label="Workspace">
          {navigation.map(({ path, label, icon: Icon }) => (
            <NavLink title={label} key={path} to={path}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <nav className="mobile-workspace" aria-label="Mobile workspace">
          {['/my-day', '/leads', '/deals', '/tasks'].map((url) => {
            const item = navigation.find((n) => n.path === url)!;
            return (
              <NavLink key={url} to={url}>
                <item.icon size={17} />
                {item.label}
              </NavLink>
            );
          })}
          <button onClick={() => showMore(true)}>
            <Menu size={17} /> More
          </button>
        </nav>
        <Modal
          isOpen={more}
          onClose={() => showMore(false)}
          title="Workspace navigation"
        >
          <nav className="mobile-menu">
            {navigation.map((n) => (
              <NavLink key={n.path} to={n.path} onClick={() => showMore(false)}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </Modal>
        <button
          className="collapse"
          onClick={() => collapse(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft />
          <span>Collapse sidebar</span>
        </button>
      </aside>
      <div className="body">
        <header className="bar">
          <span>
            {user.teamName} · {user.role}
          </span>
          <div>
            <CommandSearch />
            <button
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Use light theme' : 'Use dark theme'}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link to="/profile">{user.name}</Link>
            <button disabled={signingOut} onClick={logout}>
              Sign out
            </button>
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          {failure && <p role="alert">{failure}</p>}
          <Routes>
            <Route
              path="/profile"
              element={<Profile user={user} updated={setUser} />}
            />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/dashboard" element={<Overview />} />
            <Route path="/reports" element={<Overview report />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/import" element={<ImportRecords />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/my-day" element={<Day />} />
            <Route path="/leads/*" element={<Leads user={user} />} />
            <Route path="/deals/*" element={<Deals user={user} />} />
            {(['contacts', 'companies'] as const).map((kind) => (
              <Route
                key={kind}
                path={'/' + kind + '/*'}
                element={<Directory key={kind} kind={kind} user={user} />}
              />
            ))}
            <Route
              path="*"
              element={
                <section>
                  <h1>Page unavailable</h1>
                  <Link to="/dashboard">Return to overview</Link>
                </section>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function LiveApp() {
  return (
    <BrowserRouter>
      <Workspace />
    </BrowserRouter>
  );
}
