import React from 'react';
import {
  Search,
  Database,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { User, UserRole, Notification } from '../../types';
import { PersonaScopeControls } from './PersonaScopeControls';
import { NotificationMenu } from './NotificationMenu';
import { UserMenu } from './UserMenu';

interface TopbarProps {
  sidebarCollapsed: boolean;
  sidebarExpanded: boolean;
  onToggleSidebar: () => void;
  onOpenSearch: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currentUser: User;
  scopeMode: 'all' | 'role_strict';
  onSetScopeMode: (mode: 'all' | 'role_strict') => void;
  onSwitchRole: (role: UserRole) => void;
  onResetSeedData: () => void;
  onExportDatabaseSeedJSON: () => void;
  onLogout: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  roleDropdownOpen: boolean;
  setRoleDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notificationsOpen: boolean;
  setNotificationsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  userMenuOpen: boolean;
  setUserMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export const Topbar: React.FC<TopbarProps> = ({
  sidebarCollapsed,
  sidebarExpanded,
  onToggleSidebar,
  onOpenSearch,
  darkMode,
  onToggleDarkMode,
  currentUser,
  scopeMode,
  onSetScopeMode,
  onSwitchRole,
  onResetSeedData,
  onExportDatabaseSeedJSON,
  onLogout,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  roleDropdownOpen,
  setRoleDropdownOpen,
  notificationsOpen,
  setNotificationsOpen,
  userMenuOpen,
  setUserMenuOpen,
}) => {
  return (
    <header className="hidden md:flex h-[64px] bg-white border-b border-[#DCE1EE] px-6 items-center justify-between sticky top-0 z-20 shadow-2xs">
      <div className="flex items-center gap-3 flex-1 max-w-md min-w-0 mr-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-controls="desktop-sidebar"
          aria-expanded={sidebarExpanded}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="shrink-0 flex items-center justify-center w-9 h-9 rounded-[5px] border border-[#DCE1EE] text-[#667085] hover:bg-[#F0F2FA] hover:text-[#6558DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC] cursor-pointer transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        {/* Global Search Bar */}
        <div className="flex-1 min-w-0 relative">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#667085] cursor-pointer hover:border-[#6558DC]/60 transition-colors text-left"
          >
            <Search className="w-4 h-4 text-[#667085]" />
            <span className="flex-1 min-w-0 truncate">
              Search leads, contacts, companies, deals...
            </span>
            <kbd className="hidden lg:block shrink-0 px-1.5 py-0.5 text-[10px] bg-white border border-[#DCE1EE] rounded font-mono text-[#667085]">
              Ctrl + K
            </kbd>
          </button>
        </div>
      </div>

      {/* Right Header Utilities */}
      <div className="flex items-center gap-2.5">
        {/* Quick DB Seed JSON Export Button */}
        <button
          onClick={onExportDatabaseSeedJSON}
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] border border-[#DCE1EE] bg-[#F6F7FC] hover:bg-[#F0F2FA] text-xs font-medium text-[#18213D] transition-colors cursor-pointer"
          title="Export all tables as a relational JSON seed for your backend database"
        >
          <Database className="w-3.5 h-3.5 text-[#6558DC]" />
          <span>Export DB Seed</span>
        </button>

        {/* Persona & Data Scope Switcher */}
        <PersonaScopeControls
          currentUser={currentUser}
          scopeMode={scopeMode}
          onSetScopeMode={onSetScopeMode}
          onSwitchRole={onSwitchRole}
          onResetSeedData={onResetSeedData}
          onExportDatabaseSeedJSON={onExportDatabaseSeedJSON}
          open={roleDropdownOpen}
          onToggleOpen={() => {
            setRoleDropdownOpen(!roleDropdownOpen);
            setNotificationsOpen(false);
            setUserMenuOpen(false);
          }}
          onClose={() => setRoleDropdownOpen(false)}
        />

        {/* Dark Mode / High-Contrast Theme Toggle */}
        <button
          onClick={onToggleDarkMode}
          className="w-9 h-9 rounded-[5px] flex items-center justify-center text-[#667085] hover:text-[#18213D] hover:bg-[#F0F2FA] transition-colors cursor-pointer"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Executive Dark Mode'}
          aria-label="Toggle Dark Mode"
        >
          {darkMode ? (
            <Sun className="w-5 h-5 text-[#E3A02B]" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>

        {/* Notification Bell */}
        <NotificationMenu
          notifications={notifications}
          unreadCount={unreadCount}
          open={notificationsOpen}
          onToggleOpen={() => {
            setNotificationsOpen(!notificationsOpen);
            setRoleDropdownOpen(false);
            setUserMenuOpen(false);
          }}
          onClose={() => setNotificationsOpen(false)}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
        />

        {/* User Profile Info & Dropdown */}
        <UserMenu
          currentUser={currentUser}
          open={userMenuOpen}
          onToggleOpen={() => {
            setUserMenuOpen(!userMenuOpen);
            setNotificationsOpen(false);
            setRoleDropdownOpen(false);
          }}
          onClose={() => setUserMenuOpen(false)}
          onResetSeedData={onResetSeedData}
          onLogout={onLogout}
        />
      </div>
    </header>
  );
};
