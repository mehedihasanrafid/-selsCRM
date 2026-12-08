import { useState, useEffect } from 'react';

const SIDEBAR_STORAGE_KEY = 'salesdesk_v2_sidebar_collapsed';

export function useSidebarState() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const sidebarExpanded = !sidebarCollapsed || sidebarHovered || sidebarFocused;

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      // The sidebar still works when browser storage is unavailable.
    }
  }, [sidebarCollapsed]);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((collapsed) => !collapsed);
    setSidebarHovered(false);
    setSidebarFocused(false);
  };

  return {
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarHovered,
    setSidebarHovered,
    sidebarFocused,
    setSidebarFocused,
    sidebarExpanded,
    toggleSidebarCollapsed,
  };
}
