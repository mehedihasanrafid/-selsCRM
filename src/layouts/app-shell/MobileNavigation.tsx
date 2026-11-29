import React from 'react';
import { CRM_DATA_MODE } from '../../services/api/apiClient';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  UserPlus,
  Kanban,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon,
} from 'lucide-react';
import { NavItemConfig } from '../../config/navigation';
import { User } from '../../types';
import { cn } from '../../shared/utils/formatters';

export const MobileHeader: React.FC<{
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSearch: () => void;
  unreadCount: number;
  currentUser: User;
}> = ({
  mobileMenuOpen,
  onToggleMobileMenu,
  darkMode,
  onToggleDarkMode,
  onOpenSearch,
  unreadCount,
  currentUser,
}) => {
  const navigate = useNavigate();

  return (
    <header className="md:hidden h-[56px] bg-white border-b border-[#DCE1EE] text-[#18213D] px-4 flex items-center justify-between sticky top-0 z-40 shadow-2xs">
      <div className="flex items-center gap-2.5">
        <button
          onClick={onToggleMobileMenu}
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
          {CRM_DATA_MODE === 'demo' && <span role="status" title="Demo changes are saved in this browser" className="rounded bg-[#6558DC]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#6558DC]">Demo</span>}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          onClick={onToggleDarkMode}
          className="p-1.5 text-[#667085] hover:text-[#18213D]"
          aria-label="Toggle Dark Mode"
        >
          {darkMode ? <Sun className="w-5 h-5 text-[#E3A02B]" /> : <Moon className="w-5 h-5" />}
        </button>
        <button
          onClick={onOpenSearch}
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
  );
};

export const MobileDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  mainNavItems: NavItemConfig[];
  adminNavItems: NavItemConfig[];
}> = ({ open, onClose, mainNavItems, adminNavItems }) => {
  const location = useLocation();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-4/5 max-w-xs h-full bg-[#172348] text-white p-4 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="font-bold text-sm">SalesDesk Navigation</div>
          <button onClick={onClose} className="p-1 text-white/60">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-4 text-xs">
          <div className="space-y-1">
            {mainNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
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
                  <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-white/15 text-white font-bold">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
          <div className="pt-2 border-t border-white/10 space-y-1">
            <div className="px-3 text-[10px] text-white/40 uppercase">Workspace & System</div>
            {adminNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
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
        </div>
      </div>
    </div>
  );
};

export const MobileBottomNav: React.FC<{
  overdueTasksCount: number;
  onOpenDrawer: () => void;
}> = ({ overdueTasksCount, onOpenDrawer }) => {
  return (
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
        onClick={onOpenDrawer}
        className="flex flex-col items-center justify-center flex-1 py-1 text-[10px] text-[#667085]"
      >
        <Menu className="w-5 h-5 mb-0.5" />
        <span>More</span>
      </button>
    </nav>
  );
};
