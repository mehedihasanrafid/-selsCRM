import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Database } from 'lucide-react';
import { NavItemConfig } from '../../config/navigation';
import { cn } from '../../shared/utils/formatters';

interface DesktopSidebarProps {
  sidebarCollapsed: boolean;
  sidebarExpanded: boolean;
  onHoverChange: (hovered: boolean) => void;
  onFocusChange: (focused: boolean) => void;
  mainNavItems: NavItemConfig[];
  adminNavItems: NavItemConfig[];
  visibleLeadsCount: number;
  visibleDealsCount: number;
  onExportDatabaseSeedJSON: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  sidebarCollapsed,
  sidebarExpanded,
  onHoverChange,
  onFocusChange,
  mainNavItems,
  adminNavItems,
  visibleLeadsCount,
  visibleDealsCount,
  onExportDatabaseSeedJSON,
}) => {
  const location = useLocation();

  return (
    <aside
      aria-label="Main sidebar"
      data-collapsed={sidebarCollapsed}
      data-expanded={sidebarExpanded}
      className={cn(
        'hidden md:block shrink-0 h-screen sticky top-0 z-30 select-none transition-[width] duration-200 ease-out motion-reduce:transition-none',
        sidebarCollapsed ? 'w-[72px]' : 'w-[224px]'
      )}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onHoverChange(true);
      }}
      onPointerLeave={() => onHoverChange(false)}
      onPointerDownCapture={() => onFocusChange(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible')) onFocusChange(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onFocusChange(false);
        }
      }}
    >
      <div
        id="desktop-sidebar"
        className={cn(
          'absolute inset-y-0 left-0 flex flex-col bg-[#172348] text-white overflow-hidden transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none',
          sidebarExpanded ? 'w-[224px]' : 'w-[72px]',
          sidebarCollapsed && sidebarExpanded && 'shadow-2xl ring-1 ring-black/10'
        )}
      >
        {/* Brand Header */}
        <NavLink
          to="/dashboard"
          aria-label="SalesDesk CRM dashboard"
          className="h-[64px] shrink-0 flex items-center px-6 border-b border-white/10 gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#818CF8]"
        >
          <div className="flex items-end gap-0.5 h-6 shrink-0">
            <span className="w-1.5 h-3 bg-[#6558DC] rounded-xs" />
            <span className="w-1.5 h-4.5 bg-[#818CF8] rounded-xs" />
            <span className="w-1.5 h-6 bg-[#38BDF8] rounded-xs" />
          </div>
          <span
            aria-hidden={!sidebarExpanded}
            className={cn(
              'font-bold text-sm tracking-tight text-white whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none',
              sidebarExpanded ? 'opacity-100' : 'opacity-0'
            )}
          >
            SalesDesk CRM
          </span>
        </NavLink>

        {/* Navigation Items */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-5 text-xs">
          <nav aria-label="Sales navigation" className="space-y-0.5">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  aria-label={item.name}
                  title={!sidebarExpanded ? item.name : undefined}
                  className={cn(
                    'relative flex items-center gap-2.5 px-3 py-2 min-h-9 rounded-[5px] transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]',
                    isActive
                      ? 'bg-[#6558DC] text-white shadow-xs'
                      : 'text-white/75 hover:text-white hover:bg-white/5'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0',
                      isActive ? 'text-white' : 'text-white/60'
                    )}
                  />
                  <span
                    aria-hidden={!sidebarExpanded}
                    className={cn(
                      'flex-1 min-w-0 whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none',
                      sidebarExpanded ? 'opacity-100' : 'opacity-0'
                    )}
                  >
                    {item.name}
                  </span>
                  {item.badge && sidebarExpanded && (
                    <span
                      className={cn(
                        'shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none',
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
                  {item.badge && item.badgeDanger && !sidebarExpanded && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#DB5867]"
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-white/10">
            <div
              aria-hidden={!sidebarExpanded}
              className={cn(
                'px-3 h-4 text-[10px] font-semibold tracking-wider text-white/40 uppercase mb-1.5 whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none',
                sidebarExpanded ? 'opacity-100' : 'opacity-0'
              )}
            >
              Workspace & System
            </div>
            <nav aria-label="Workspace navigation" className="space-y-0.5">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname.startsWith(item.path);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    aria-label={item.name}
                    title={!sidebarExpanded ? item.name : undefined}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 min-h-9 rounded-[5px] transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]',
                      isActive
                        ? 'bg-[#6558DC] text-white shadow-xs'
                        : 'text-white/75 hover:text-white hover:bg-white/5'
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        isActive ? 'text-white' : 'text-white/60'
                      )}
                    />
                    <span
                      aria-hidden={!sidebarExpanded}
                      className={cn(
                        'whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none',
                        sidebarExpanded ? 'opacity-100' : 'opacity-0'
                      )}
                    >
                      {item.name}
                    </span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Seed Data Status Footer */}
        <div className="h-[64px] shrink-0 p-3 border-t border-white/10 bg-black/15">
          <div className="h-full flex items-center gap-2">
            <button
              onClick={onExportDatabaseSeedJSON}
              className="relative shrink-0 w-12 h-9 -ml-0.5 flex items-center justify-center rounded hover:bg-white/10 text-white/80 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]"
              aria-label="Download Full Relational DB Seed JSON"
              title="Download Full Relational DB Seed JSON"
            >
              <Database className="w-4 h-4" />
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-1.5 w-1.5 h-1.5 rounded-full bg-[#28A76A]"
              />
            </button>
            <div
              aria-hidden={!sidebarExpanded}
              className={cn(
                'min-w-0 whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none',
                sidebarExpanded ? 'opacity-100' : 'opacity-0'
              )}
            >
              <div className="text-[11px] font-semibold text-white truncate">
                DB Seed Active
              </div>
              <div className="text-[10px] text-white/55">
                {visibleLeadsCount} Leads · {visibleDealsCount} Deals
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
