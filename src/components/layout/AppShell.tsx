import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  UserPlus,
  Users,
  Building2,
  Kanban,
  Activity as ActivityIcon,
  CheckSquare,
  CalendarClock,
  BarChart3,
  ShieldCheck,
  GitBranch,
  Sliders,
  FileSpreadsheet,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  History,
  Trash2,
  ChevronDown,
  User as UserIcon,
  LogOut,
  Sparkles,
  Zap,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { cn, formatBDT } from '../../utils/formatters';
import { UserRole } from '../../types';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    currentUser,
    switchRole,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    visibleLeads,
    visibleDeals,
    visibleContacts,
    visibleCompanies,
    visibleTasks,
    toasts,
    dismissToast,
  } = useCRM();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const overdueTasksCount = visibleTasks.filter((t) => t.status === 'overdue').length;

  // Bind Ctrl+K / Cmd+K for Global Search (D07)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setRoleDropdownOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const mainNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    {
      name: 'My Day',
      path: '/my-day',
      icon: CalendarCheck,
      badge: overdueTasksCount > 0 ? String(overdueTasksCount) : undefined,
      badgeDanger: true,
    },
    { name: 'Leads', path: '/leads', icon: UserPlus },
    { name: 'Contacts', path: '/contacts', icon: Users },
    { name: 'Companies', path: '/companies', icon: Building2 },
    { name: 'Deals', path: '/deals', icon: Kanban },
    { name: 'Activities', path: '/activities', icon: ActivityIcon },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Meetings', path: '/meetings', icon: CalendarClock },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
  ];

  const adminNavItems = [
    { name: 'Users & Teams', path: '/users', icon: ShieldCheck, roles: ['admin', 'manager'] },
    { name: 'Pipelines', path: '/pipelines', icon: GitBranch, roles: ['admin'] },
    { name: 'Custom Fields', path: '/custom-fields', icon: Sliders, roles: ['admin'] },
    { name: 'Import / Export', path: '/import', icon: FileSpreadsheet, roles: ['admin', 'manager'] },
    { name: 'Automations', path: '/automations', icon: Zap, roles: ['admin'] },
    { name: 'Audit Log', path: '/audit', icon: History, roles: ['admin'] },
    { name: 'Trash & Restore', path: '/trash', icon: Trash2, roles: ['admin'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['admin'] },
  ];

  const filteredAdminNav = adminNavItems.filter(
    (item) => !item.roles || item.roles.includes(currentUser.role)
  );

  const handleRoleSelect = (role: UserRole) => {
    switchRole(role);
    setRoleDropdownOpen(false);
  };

  // Global Search live filtering (D07)
  const q = searchQuery.trim().toLowerCase();
  const matchedLeads = q
    ? visibleLeads.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          l.email.toLowerCase().includes(q)
      )
    : [];
  const matchedDeals = q
    ? visibleDeals.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.companyName.toLowerCase().includes(q) ||
          d.contactName.toLowerCase().includes(q)
      )
    : [];
  const matchedContacts = q
    ? visibleContacts.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.companyName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.email.toLowerCase().includes(q)
      )
    : [];
  const matchedCompanies = q
    ? visibleCompanies.filter(
        (c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)
      )
    : [];

  return (
    <div className="min-h-screen bg-[#F6F7FC] flex flex-col md:flex-row antialiased">
      {/* DESKTOP SIDEBAR (224px width, #172348 Navy background) */}
      <aside className="hidden md:flex flex-col w-[224px] bg-[#172348] text-white shrink-0 h-screen sticky top-0 z-30 select-none">
        {/* Brand Header */}
        <div
          onClick={() => navigate('/dashboard')}
          className="h-[64px] flex items-center px-5 border-b border-white/10 gap-2.5 cursor-pointer"
        >
          <div className="flex items-end gap-0.5 h-6">
            <span className="w-1.5 h-3 bg-[#6558DC] rounded-xs" />
            <span className="w-1.5 h-4.5 bg-[#818CF8] rounded-xs" />
            <span className="w-1.5 h-6 bg-[#38BDF8] rounded-xs" />
          </div>
          <div className="font-bold text-base tracking-tight text-white">SalesDesk CRM</div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 text-xs">
          <nav className="space-y-0.5">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center justify-between px-3 py-2 rounded-[5px] transition-all font-medium',
                    isActive
                      ? 'bg-[#6558DC] text-white shadow-xs'
                      : 'text-white/75 hover:text-white hover:bg-white/5'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-white/60')} />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        'text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none',
                        item.badgeDanger
                          ? 'bg-[#DB5867] text-white'
                          : isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white/10 text-white/70'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {filteredAdminNav.length > 0 && (
            <div className="pt-3 border-t border-white/10">
              <div className="px-3 text-[10px] font-semibold tracking-wider text-white/40 uppercase mb-1.5">
                Management
              </div>
              <nav className="space-y-0.5">
                {filteredAdminNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.startsWith(item.path);
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={cn(
                        'flex items-center justify-between px-3 py-2 rounded-[5px] transition-all font-medium',
                        isActive
                          ? 'bg-[#6558DC] text-white shadow-xs'
                          : 'text-white/75 hover:text-white hover:bg-white/5'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-white/60')} />
                        <span>{item.name}</span>
                      </div>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        {/* User Scope / Role Indicator */}
        <div className="p-3 border-t border-white/10 bg-black/15">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="w-2 h-2 rounded-full bg-[#28A76A]" />
            <div className="flex-1 truncate">
              <div className="text-[11px] font-semibold text-white truncate">
                {currentUser.teamName}
              </div>
              <div className="text-[10px] text-white/55 capitalize">
                {currentUser.role} Scope · Asia/Dhaka
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER (56px) */}
      <header className="md:hidden h-[56px] bg-white border-b border-[#DCE1EE] text-[#18213D] px-4 flex items-center justify-between sticky top-0 z-40 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-[#18213D] hover:bg-[#F0F2FA] rounded"
            aria-label="Open menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2 font-bold text-sm text-[#18213D]">
            <div className="flex items-end gap-0.5 h-4">
              <span className="w-1 h-2 bg-[#6558DC] rounded-xs" />
              <span className="w-1 h-3 bg-[#818CF8] rounded-xs" />
              <span className="w-1 h-4 bg-[#38BDF8] rounded-xs" />
            </div>
            SalesDesk CRM
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSearchOpen(true)}
            className="p-1.5 text-[#667085] hover:text-[#18213D]"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate('/notifications')}
            className="p-1.5 text-[#667085] hover:text-[#18213D] relative"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#DB5867] rounded-full" />
            )}
          </button>
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            onClick={() => navigate('/profile')}
            className="w-7 h-7 rounded-full object-cover border border-[#DCE1EE] cursor-pointer ml-1"
          />
        </div>
      </header>

      {/* MOBILE DRAWER MENU */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-4/5 max-w-xs h-full bg-[#172348] text-white p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="font-bold text-sm">SalesDesk Navigation</div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-white/60">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Role Switcher */}
            <div className="py-3 border-b border-white/10">
              <div className="text-[10px] text-white/50 uppercase mb-1.5">Demo Role Switcher</div>
              <div className="grid grid-cols-3 gap-1 text-[11px]">
                {(['manager', 'executive', 'admin'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRoleSelect(r)}
                    className={cn(
                      'py-1.5 px-2 rounded capitalize font-semibold',
                      currentUser.role === r
                        ? 'bg-[#6558DC] text-white'
                        : 'bg-white/10 text-white/70'
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-4 text-xs">
              <div className="space-y-1">
                {mainNavItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center justify-between px-3 py-2 rounded-[5px]',
                      location.pathname.startsWith(item.path)
                        ? 'bg-[#6558DC] text-white'
                        : 'text-white/70 hover:bg-white/5'
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#DB5867] text-white font-bold">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
              {filteredAdminNav.length > 0 && (
                <div className="pt-2 border-t border-white/10 space-y-1">
                  <div className="px-3 text-[10px] text-white/40 uppercase">Administration</div>
                  {filteredAdminNav.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-[5px]',
                        location.pathname.startsWith(item.path)
                          ? 'bg-[#6558DC] text-white'
                          : 'text-white/70 hover:bg-white/5'
                      )}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* DESKTOP TOPBAR (64px height) */}
        <header className="hidden md:flex h-[64px] bg-white border-b border-[#DCE1EE] px-6 items-center justify-between sticky top-0 z-20 shadow-2xs">
          {/* Global Search Bar */}
          <div className="w-96 relative">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#667085] cursor-pointer hover:border-[#6558DC]/60 transition-colors text-left"
            >
              <Search className="w-4 h-4 text-[#667085]" />
              <span className="flex-1">Search leads, contacts, companies, deals...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-[#DCE1EE] rounded font-mono text-[#667085]">
                Ctrl + K
              </kbd>
            </button>
          </div>

          {/* Right Header Utilities: Role Switcher, Notifications, Help, User Profile */}
          <div className="flex items-center gap-3">
            {/* Interactive Demo Role Switcher Badge */}
            <div className="relative">
              <button
                onClick={() => {
                  setRoleDropdownOpen(!roleDropdownOpen);
                  setNotificationsOpen(false);
                  setUserMenuOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-[5px] bg-[#6558DC]/10 hover:bg-[#6558DC]/15 border border-[#6558DC]/30 text-xs font-semibold text-[#6558DC] transition-colors cursor-pointer"
                title="Switch role to test permissions and visibility"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Role: <span className="capitalize">{currentUser.role}</span> (
                  {currentUser.name.split(' ')[0]})
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6558DC]" />
              </button>

              {roleDropdownOpen && (
                <div
                  className="absolute right-0 mt-1.5 w-64 bg-white border border-[#DCE1EE] rounded-[6px] shadow-xl py-1.5 z-50 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3 py-1.5 text-[10px] font-bold text-[#667085] border-b border-[#DCE1EE] uppercase tracking-wider">
                    Switch Active Demo Role
                  </div>
                  <button
                    onClick={() => handleRoleSelect('manager')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
                      currentUser.role === 'manager' && 'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">Farhad Islam — Sales Manager</span>
                    <span className="text-[11px] text-[#667085]">
                      D03 Dashboard · Team Alpha scope
                    </span>
                  </button>
                  <button
                    onClick={() => handleRoleSelect('executive')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
                      currentUser.role === 'executive' &&
                        'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">
                      Mitu Ahmed — Sales Executive
                    </span>
                    <span className="text-[11px] text-[#667085]">
                      D02 Dashboard · Own records only
                    </span>
                  </button>
                  <button
                    onClick={() => handleRoleSelect('admin')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col cursor-pointer',
                      currentUser.role === 'admin' && 'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">
                      Zahir Ahmed — Administrator
                    </span>
                    <span className="text-[11px] text-[#667085]">
                      D04 Dashboard · All 3 teams & config
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell (D06) */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setRoleDropdownOpen(false);
                  setUserMenuOpen(false);
                }}
                className="w-9 h-9 rounded-[5px] flex items-center justify-center text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors relative cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#DB5867] border-2 border-white rounded-full" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE1EE] rounded-[8px] shadow-xl py-2 z-50 text-xs">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-[#DCE1EE]">
                    <span className="font-bold text-sm text-[#18213D]">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      onClick={() => markAllNotificationsRead()}
                      className="text-[11px] text-[#6558DC] font-medium hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#DCE1EE]/60">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotificationsOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={cn(
                          'p-3 hover:bg-[#F6F7FC] cursor-pointer transition-colors',
                          !n.read && 'bg-[#6558DC]/5'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#18213D]">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#6558DC]" />}
                        </div>
                        <p className="text-[11px] text-[#667085] mt-0.5">{n.message}</p>
                        <span className="text-[10px] text-[#667085]/70 mt-1 block">
                          {n.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 px-4 border-t border-[#DCE1EE] text-center">
                    <button
                      onClick={() => {
                        setNotificationsOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-semibold text-[#6558DC] hover:underline cursor-pointer"
                    >
                      Open Notification Center →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Help Icon */}
            <button
              onClick={() => navigate('/settings')}
              className="w-9 h-9 rounded-[5px] flex items-center justify-center text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors cursor-pointer"
              title="System Settings & Help"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            {/* User Profile Info & Dropdown (D08 / D01) */}
            <div className="relative pl-2 border-l border-[#DCE1EE]">
              <button
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setNotificationsOpen(false);
                  setRoleDropdownOpen(false);
                }}
                className="flex items-center gap-2.5 py-1 px-1.5 rounded-[5px] hover:bg-[#F6F7FC] transition-colors cursor-pointer"
              >
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover border border-[#DCE1EE]"
                />
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-bold text-[#18213D] leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-[11px] text-[#667085]">
                    {currentUser.role === 'manager'
                      ? 'Sales Manager'
                      : currentUser.role === 'admin'
                      ? 'System Admin'
                      : 'Sales Executive'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#DCE1EE] rounded-[8px] shadow-xl py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-[#DCE1EE]">
                    <div className="font-bold text-[#18213D]">{currentUser.name}</div>
                    <div className="text-[11px] text-[#667085] truncate">{currentUser.email}</div>
                  </div>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex items-center gap-2 text-[#18213D] cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-[#667085]" />
                    <span>My Profile & Password (D08)</span>
                  </button>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/notifications');
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex items-center gap-2 text-[#18213D] cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-[#667085]" />
                    <span>Notification Center (D06)</span>
                  </button>
                  <div className="border-t border-[#DCE1EE] my-1" />
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#FFF5F5] flex items-center gap-2 text-[#DB5867] font-semibold cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out (D01 Login)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">{children}</main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (Sticky, 64px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#DCE1EE] flex items-center justify-around z-40 px-2 shadow-lg">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center flex-1 py-1 text-[10px]',
              isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]'
            )
          }
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/my-day"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center flex-1 py-1 text-[10px] relative',
              isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]'
            )
          }
        >
          <CalendarCheck className="w-5 h-5 mb-0.5" />
          <span>My Day</span>
          {overdueTasksCount > 0 && (
            <span className="absolute top-0.5 right-4 w-4 h-4 rounded-full bg-[#DB5867] text-white text-[9px] flex items-center justify-center font-bold">
              {overdueTasksCount}
            </span>
          )}
        </NavLink>
        <NavLink
          to="/leads"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center flex-1 py-1 text-[10px]',
              isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]'
            )
          }
        >
          <UserPlus className="w-5 h-5 mb-0.5" />
          <span>Leads</span>
        </NavLink>
        <NavLink
          to="/deals"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center flex-1 py-1 text-[10px]',
              isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]'
            )
          }
        >
          <Kanban className="w-5 h-5 mb-0.5" />
          <span>Deals</span>
        </NavLink>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center flex-1 py-1 text-[10px] text-[#667085]"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>

      {/* GLOBAL SEARCH COMMAND PALETTE MODAL (D07) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4 bg-[#18213D]/50 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#DCE1EE] rounded-[8px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center px-4 border-b border-[#DCE1EE]">
              <Search className="w-5 h-5 text-[#6558DC] mr-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search across ${currentUser.role} scope by name, phone (+880), email, company...`}
                className="w-full py-3.5 text-sm text-[#18213D] focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-[#667085] hover:text-[#18213D] mr-2"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setSearchOpen(false)}
                className="text-[#667085] hover:text-[#18213D] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-96 overflow-y-auto text-xs space-y-4">
              {!q ? (
                <div>
                  <div className="text-[11px] font-semibold text-[#667085] uppercase mb-2">
                    Quick Navigation ({currentUser.role} scope)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        navigate('/leads');
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-[#6558DC]" />
                      <div>
                        <div className="font-semibold text-[#18213D]">Leads Directory</div>
                        <div className="text-[10px] text-[#667085]">
                          {visibleLeads.length} accessible records
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        navigate('/deals');
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                    >
                      <Kanban className="w-4 h-4 text-[#28A76A]" />
                      <div>
                        <div className="font-semibold text-[#18213D]">Deal Pipeline Kanban</div>
                        <div className="text-[10px] text-[#667085]">
                          {visibleDeals.length} deals in scope
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        navigate('/my-day');
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4 text-[#E3A02B]" />
                      <div>
                        <div className="font-semibold text-[#18213D]">My Day Agenda</div>
                        <div className="text-[10px] text-[#667085]">
                          {visibleTasks.length} tasks ({overdueTasksCount} overdue)
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        navigate('/reports');
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4 text-[#3B82F6]" />
                      <div>
                        <div className="font-semibold text-[#18213D]">Sales Reports & Funnel</div>
                        <div className="text-[10px] text-[#667085]">7 analytical reports</div>
                      </div>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {matchedLeads.length === 0 &&
                    matchedDeals.length === 0 &&
                    matchedContacts.length === 0 &&
                    matchedCompanies.length === 0 && (
                      <div className="py-8 text-center text-[#667085]">
                        No accessible records match <strong>"{searchQuery}"</strong> within your{' '}
                        <span className="capitalize">{currentUser.role}</span> permission scope.
                      </div>
                    )}

                  {matchedLeads.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                        Leads ({matchedLeads.length})
                      </div>
                      <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                        {matchedLeads.map((l) => (
                          <button
                            key={l.id}
                            onClick={() => {
                              navigate(`/leads/${l.id}`);
                              setSearchOpen(false);
                            }}
                            className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <span className="font-bold text-[#18213D]">{l.name}</span>
                              <span className="text-[#667085] ml-2">· {l.company}</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#6558DC]">{l.phone}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchedDeals.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                        Deals ({matchedDeals.length})
                      </div>
                      <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                        {matchedDeals.map((d) => (
                          <button
                            key={d.id}
                            onClick={() => {
                              navigate(`/deals/${d.id}`);
                              setSearchOpen(false);
                            }}
                            className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <span className="font-bold text-[#18213D]">{d.title}</span>
                              <span className="text-[#667085] ml-2">· {d.companyName}</span>
                            </div>
                            <span className="font-bold text-[#28A76A]">{formatBDT(d.value)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchedContacts.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                        Contacts ({matchedContacts.length})
                      </div>
                      <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                        {matchedContacts.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              navigate(`/contacts/${c.id}`);
                              setSearchOpen(false);
                            }}
                            className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <span className="font-bold text-[#18213D]">{c.name}</span>
                              <span className="text-[#667085] ml-2">· {c.companyName}</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#667085]">{c.phone}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchedCompanies.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                        Companies ({matchedCompanies.length})
                      </div>
                      <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                        {matchedCompanies.map((comp) => (
                          <button
                            key={comp.id}
                            onClick={() => {
                              navigate(`/companies/${comp.id}`);
                              setSearchOpen(false);
                            }}
                            className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-bold text-[#18213D]">{comp.name}</span>
                            <span className="text-[11px] text-[#667085]">{comp.industry}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATIONS OVERLAY */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 md:bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cn(
                'pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-[6px] shadow-lg border text-xs font-medium animate-in slide-in-from-bottom-2 duration-200',
                t.type === 'success' && 'bg-white border-[#28A76A] text-[#18213D]',
                t.type === 'error' && 'bg-[#FFF5F5] border-[#DB5867] text-[#DB5867]',
                t.type === 'warning' && 'bg-[#FFFBEB] border-[#E3A02B] text-[#92400E]',
                t.type === 'info' && 'bg-white border-[#6558DC] text-[#18213D]'
              )}
            >
              <div className="flex items-center gap-2">
                {t.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-[#DB5867] shrink-0" />
                ) : (
                  <CheckCircle2
                    className={cn(
                      'w-4 h-4 shrink-0',
                      t.type === 'success'
                        ? 'text-[#28A76A]'
                        : t.type === 'warning'
                        ? 'text-[#D97706]'
                        : 'text-[#6558DC]'
                    )}
                  />
                )}
                <span>{t.message}</span>
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-[#667085] hover:text-[#18213D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
