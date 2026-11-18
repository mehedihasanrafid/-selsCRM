import React, { useState } from 'react';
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
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { cn } from '../../utils/formatters';
import { UserRole } from '../../types';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { currentUser, switchRole, notifications } = useCRM();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter(n => !n.read).length;

  const mainNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Day (Tasks)', path: '/my-day', icon: CalendarCheck, badge: '5' },
    { name: 'Leads', path: '/leads', icon: UserPlus, badge: '248' },
    { name: 'Contacts', path: '/contacts', icon: Users },
    { name: 'Companies', path: '/companies', icon: Building2 },
    { name: 'Deals (Pipeline)', path: '/deals', icon: Kanban },
    { name: 'Activities', path: '/activities', icon: ActivityIcon },
    { name: 'Tasks & Follow-ups', path: '/tasks', icon: CheckSquare },
    { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
  ];

  const adminNavItems = [
    { name: 'Users & Teams', path: '/users', icon: ShieldCheck, roles: ['admin', 'manager'] },
    { name: 'Pipelines', path: '/pipelines', icon: GitBranch, roles: ['admin'] },
    { name: 'Custom Fields', path: '/custom-fields', icon: Sliders, roles: ['admin'] },
    { name: 'Import / Export', path: '/import', icon: FileSpreadsheet, roles: ['admin', 'manager'] },
    { name: 'Audit Log', path: '/audit', icon: History, roles: ['admin'] },
    { name: 'Trash & Restore', path: '/trash', icon: Trash2, roles: ['admin'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['admin'] },
  ];

  const filteredAdminNav = adminNavItems.filter(
    item => !item.roles || item.roles.includes(currentUser.role)
  );

  const handleRoleSelect = (role: UserRole) => {
    switchRole(role);
    setRoleDropdownOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FC] flex flex-col md:flex-row antialiased">
      {/* DESKTOP SIDEBAR (224px width, #172348 Navy background) */}
      <aside className="hidden md:flex flex-col w-[224px] bg-[#172348] text-white shrink-0 h-screen sticky top-0 z-30 select-none">
        {/* Brand Header */}
        <div className="h-[64px] flex items-center px-5 border-b border-white/10 gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#6558DC] flex items-center justify-center font-bold text-white shadow-md">
            <span className="text-lg">S</span>
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
              SalesDesk <span className="text-[10px] bg-[#6558DC] px-1.5 py-0.5 rounded text-white font-medium">CRM</span>
            </div>
            <div className="text-[11px] text-white/50">Enterprise Edition</div>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-xs">
          <div>
            <div className="px-3 text-[10px] font-semibold tracking-wider text-white/40 uppercase mb-2">
              Main Modules
            </div>
            <nav className="space-y-0.5">
              {mainNavItems.map(item => {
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
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-white/60')} />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded font-semibold',
                          isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-white/70'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {filteredAdminNav.length > 0 && (
            <div>
              <div className="px-3 text-[10px] font-semibold tracking-wider text-white/40 uppercase mb-2">
                Administration
              </div>
              <nav className="space-y-0.5">
                {filteredAdminNav.map(item => {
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
                          : 'text-white/70 hover:text-white hover:bg-white/5'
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
        <div className="p-3 border-t border-white/10 bg-black/10">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-2 h-2 rounded-full bg-[#28A76A]" />
            <div className="flex-1 truncate">
              <div className="text-[11px] font-medium text-white truncate">{currentUser.teamName}</div>
              <div className="text-[10px] text-white/50 capitalize">{currentUser.role} Scope</div>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER (56px) */}
      <header className="md:hidden h-14 bg-[#172348] text-white px-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-white/80 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="flex items-center gap-2 font-bold text-sm text-white">
            <div className="w-6 h-6 rounded bg-[#6558DC] flex items-center justify-center text-xs">S</div>
            SalesDesk CRM
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            className="p-1.5 text-white/80 hover:text-white"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-1.5 text-white/80 hover:text-white relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#DB5867] rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER MENU */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/50" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-4/5 max-w-xs h-full bg-[#172348] text-white p-4 flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="font-bold text-sm">Navigation Menu</div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-white/60">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4 space-y-4 text-sm">
              <div className="space-y-1">
                {mainNavItems.map(item => (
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
              {filteredAdminNav.length > 0 && (
                <div className="pt-2 border-t border-white/10 space-y-1">
                  <div className="px-3 text-xs text-white/40 uppercase">Admin</div>
                  {filteredAdminNav.map(item => (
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
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* DESKTOP TOPBAR (64px height) */}
        <header className="hidden md:flex h-[64px] bg-white border-b border-[#DCE1EE] px-6 items-center justify-between sticky top-0 z-20 shadow-xs">
          {/* Global Search Bar */}
          <div className="w-80 relative">
            <div
              onClick={() => setSearchOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#667085] cursor-pointer hover:border-[#6558DC]/60 transition-colors"
            >
              <Search className="w-4 h-4 text-[#667085]" />
              <span className="flex-1">Search leads, contacts, deals...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-[#DCE1EE] rounded font-mono text-[#667085]">
                ⌘K
              </kbd>
            </div>
          </div>

          {/* Right Header Utilities: Role Switcher, Notifications, User Profile */}
          <div className="flex items-center gap-4">
            {/* Interactive Demo Role Switcher Badge */}
            <div className="relative">
              <button
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-[5px] bg-[#6558DC]/10 hover:bg-[#6558DC]/15 border border-[#6558DC]/30 text-xs font-semibold text-[#6558DC] transition-colors"
                title="Switch role to test permissions and visibility"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Role: <span className="capitalize">{currentUser.role}</span> ({currentUser.name.split(' ')[0]})</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6558DC]" />
              </button>

              {roleDropdownOpen && (
                <div
                  className="absolute right-0 mt-1.5 w-60 bg-white border border-[#DCE1EE] rounded-[6px] shadow-lg py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-[#667085] border-b border-[#DCE1EE] uppercase tracking-wider">
                    Switch Active Role
                  </div>
                  <button
                    onClick={() => handleRoleSelect('manager')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col',
                      currentUser.role === 'manager' && 'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">Farhad Islam — Sales Manager</span>
                    <span className="text-[11px] text-[#667085]">Team Alpha scope · Target & Reassign</span>
                  </button>
                  <button
                    onClick={() => handleRoleSelect('executive')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col',
                      currentUser.role === 'executive' && 'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">Mitu Ahmed — Sales Executive</span>
                    <span className="text-[11px] text-[#667085]">Own assigned records only</span>
                  </button>
                  <button
                    onClick={() => handleRoleSelect('admin')}
                    className={cn(
                      'w-full text-left px-3 py-2 hover:bg-[#F6F7FC] flex flex-col',
                      currentUser.role === 'admin' && 'bg-[#6558DC]/5 text-[#6558DC] font-semibold'
                    )}
                  >
                    <span className="font-semibold text-[#18213D]">Zahir Ahmed — Administrator</span>
                    <span className="text-[11px] text-[#667085]">Full system access · All 3 teams</span>
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="w-9 h-9 rounded-[5px] flex items-center justify-center text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#DB5867] rounded-full" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE1EE] rounded-[6px] shadow-xl py-2 z-50 text-xs">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-[#DCE1EE]">
                    <span className="font-semibold text-sm text-[#18213D]">Notifications</span>
                    <span className="text-[11px] text-[#6558DC] cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#DCE1EE]/60">
                    {notifications.map(n => (
                      <div key={n.id} className={cn('p-3 hover:bg-[#F6F7FC]', !n.read && 'bg-[#6558DC]/5')}>
                        <div className="font-semibold text-[#18213D]">{n.title}</div>
                        <p className="text-[11px] text-[#667085] mt-0.5">{n.message}</p>
                        <span className="text-[10px] text-[#667085]/70 mt-1 block">{n.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Info */}
            <div className="flex items-center gap-3 pl-2 border-l border-[#DCE1EE]">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover border border-[#DCE1EE]"
              />
              <div className="hidden xl:block text-left">
                <div className="text-xs font-semibold text-[#18213D] leading-tight">{currentUser.name}</div>
                <div className="text-[10px] text-[#667085] capitalize">{currentUser.role === 'manager' ? 'Sales Manager' : currentUser.role === 'admin' ? 'System Admin' : 'Sales Executive'}</div>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (Sticky, 64px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#DCE1EE] flex items-center justify-around z-40 px-2 shadow-lg">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            cn('flex flex-col items-center justify-center flex-1 py-1 text-[10px]', isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]')
          }
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/my-day"
          className={({ isActive }) =>
            cn('flex flex-col items-center justify-center flex-1 py-1 text-[10px]', isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]')
          }
        >
          <CalendarCheck className="w-5 h-5 mb-0.5" />
          <span>My Day</span>
        </NavLink>
        <NavLink
          to="/leads"
          className={({ isActive }) =>
            cn('flex flex-col items-center justify-center flex-1 py-1 text-[10px]', isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]')
          }
        >
          <UserPlus className="w-5 h-5 mb-0.5" />
          <span>Leads</span>
        </NavLink>
        <NavLink
          to="/deals"
          className={({ isActive }) =>
            cn('flex flex-col items-center justify-center flex-1 py-1 text-[10px]', isActive ? 'text-[#6558DC] font-semibold' : 'text-[#667085]')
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

      {/* GLOBAL SEARCH COMMAND PALETTE MODAL */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-[#18213D]/50 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#DCE1EE] rounded-[8px] shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center px-4 border-b border-[#DCE1EE]">
              <Search className="w-5 h-5 text-[#667085] mr-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search leads, deals, contacts, companies..."
                className="w-full py-3 text-sm text-[#18213D] focus:outline-none"
                autoFocus
              />
              <button onClick={() => setSearchOpen(false)} className="text-[#667085] hover:text-[#18213D]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto text-xs space-y-3">
              <div>
                <div className="text-[11px] font-semibold text-[#667085] uppercase mb-1">Quick Links</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { navigate('/leads'); setSearchOpen(false); }}
                    className="flex items-center gap-2 p-2 rounded border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left"
                  >
                    <UserPlus className="w-4 h-4 text-[#6558DC]" />
                    <span>All Leads (248)</span>
                  </button>
                  <button
                    onClick={() => { navigate('/deals'); setSearchOpen(false); }}
                    className="flex items-center gap-2 p-2 rounded border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left"
                  >
                    <Kanban className="w-4 h-4 text-[#28A76A]" />
                    <span>Deals Pipeline (৳ 1.24 Cr)</span>
                  </button>
                  <button
                    onClick={() => { navigate('/my-day'); setSearchOpen(false); }}
                    className="flex items-center gap-2 p-2 rounded border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left"
                  >
                    <CalendarCheck className="w-4 h-4 text-[#E3A02B]" />
                    <span>My Day Tasks (5)</span>
                  </button>
                  <button
                    onClick={() => { navigate('/reports'); setSearchOpen(false); }}
                    className="flex items-center gap-2 p-2 rounded border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left"
                  >
                    <BarChart3 className="w-4 h-4 text-[#3B82F6]" />
                    <span>Reports & Funnel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
