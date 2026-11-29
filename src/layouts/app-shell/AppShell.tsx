import React, { useState, useEffect } from 'react';
import { useCRM } from '../../state/crm/useCRM';
import { getMainNavItems, ADMIN_NAV_ITEMS } from '../../config/navigation';
import { useSidebarState } from './hooks/useSidebarState';
import { useThemeMode } from './hooks/useThemeMode';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileHeader, MobileDrawer, MobileBottomNav } from './MobileNavigation';
import { Topbar } from './Topbar';
import { GlobalSearch } from './GlobalSearch';
import { ToastViewport } from './ToastViewport';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    mode,
    currentUser,
    switchRole,
    scopeMode,
    setScopeMode,
    resetSeedData,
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const {
    sidebarCollapsed,
    setSidebarHovered,
    setSidebarFocused,
    sidebarExpanded,
    toggleSidebarCollapsed,
  } = useSidebarState();

  const { darkMode, toggleDarkMode } = useThemeMode();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const overdueTasksCount = visibleTasks.filter((t) => t.status === 'overdue').length;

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

  const mainNavItems = getMainNavItems({
    overdueTasksCount,
    visibleLeadsCount: visibleLeads.length,
    visibleDealsCount: visibleDeals.length,
  });

  return (
    <div className="min-h-screen bg-[#F6F7FC] flex flex-col md:flex-row antialiased">
      {/* Hover previews overlay the page so its content stays in place. */}
      <DesktopSidebar
        sidebarCollapsed={sidebarCollapsed}
        sidebarExpanded={sidebarExpanded}
        onHoverChange={setSidebarHovered}
        onFocusChange={setSidebarFocused}
        mainNavItems={mainNavItems}
        adminNavItems={mode === 'api' && currentUser.role !== 'admin' ? ADMIN_NAV_ITEMS.filter(item=>currentUser.role==='manager'&&item.path==='/users') : ADMIN_NAV_ITEMS}
        visibleLeadsCount={visibleLeads.length}
        visibleDealsCount={visibleDeals.length}
      />

      {/* MOBILE HEADER (56px) */}
      <MobileHeader
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        onOpenSearch={() => setSearchOpen(true)}
        unreadCount={unreadCount}
        currentUser={currentUser}
      />

      {/* MOBILE DRAWER MENU */}
      <MobileDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        mainNavItems={mainNavItems}
        adminNavItems={mode === 'api' && currentUser.role !== 'admin' ? ADMIN_NAV_ITEMS.filter(item=>currentUser.role==='manager'&&item.path==='/users') : ADMIN_NAV_ITEMS}
      />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* DESKTOP TOPBAR (64px height) */}
        <Topbar
          sidebarCollapsed={sidebarCollapsed}
          sidebarExpanded={sidebarExpanded}
          onToggleSidebar={toggleSidebarCollapsed}
          onOpenSearch={() => setSearchOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentUser={currentUser}
          scopeMode={scopeMode}
          onSetScopeMode={setScopeMode}
          onSwitchRole={switchRole}
          onResetSeedData={resetSeedData}
            onLogout={logout}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkNotificationRead={markNotificationRead}
          onMarkAllNotificationsRead={markAllNotificationsRead}
          roleDropdownOpen={roleDropdownOpen}
          setRoleDropdownOpen={setRoleDropdownOpen}
          notificationsOpen={notificationsOpen}
          setNotificationsOpen={setNotificationsOpen}
          userMenuOpen={userMenuOpen}
          setUserMenuOpen={setUserMenuOpen}
        />

        {/* PAGE CONTENT */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">{children}</main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (Sticky, 64px) */}
      <MobileBottomNav
        overdueTasksCount={overdueTasksCount}
        onOpenDrawer={() => setMobileMenuOpen(true)}
      />

      {/* GLOBAL SEARCH COMMAND PALETTE MODAL */}
      <GlobalSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        visibleLeads={visibleLeads}
        visibleDeals={visibleDeals}
        visibleContacts={visibleContacts}
        visibleCompanies={visibleCompanies}
      />

      {/* TOAST NOTIFICATIONS OVERLAY */}
      <ToastViewport toasts={toasts} onDismissToast={dismissToast} />
    </div>
  );
};
