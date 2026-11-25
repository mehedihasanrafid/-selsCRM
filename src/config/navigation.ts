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
  History,
  Trash2,
  Zap,
  Globe,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  badgeDanger?: boolean;
}

export function getMainNavItems(counts: {
  overdueTasksCount: number;
  visibleLeadsCount: number;
  visibleDealsCount: number;
}): NavItemConfig[] {
  return [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    {
      name: 'My Day',
      path: '/my-day',
      icon: CalendarCheck,
      badge: counts.overdueTasksCount > 0 ? String(counts.overdueTasksCount) : undefined,
      badgeDanger: true,
    },
    {
      name: 'Leads',
      path: '/leads',
      icon: UserPlus,
      badge: String(counts.visibleLeadsCount),
    },
    { name: 'Contacts', path: '/contacts', icon: Users },
    { name: 'Companies', path: '/companies', icon: Building2 },
    {
      name: 'Deals (Pipeline)',
      path: '/deals',
      icon: Kanban,
      badge: String(counts.visibleDealsCount),
    },
    { name: 'Activities', path: '/activities', icon: ActivityIcon },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Meetings', path: '/meetings', icon: CalendarClock },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
  ];
}

export const ADMIN_NAV_ITEMS: NavItemConfig[] = [
  { name: 'Users & Teams', path: '/users', icon: ShieldCheck },
  { name: 'Pipelines', path: '/pipelines', icon: GitBranch },
  { name: 'Custom Fields', path: '/custom-fields', icon: Sliders },
  { name: 'Import / Export', path: '/import', icon: FileSpreadsheet },
  { name: 'Automations', path: '/automations', icon: Zap },
  { name: 'Audit Log', path: '/audit', icon: History },
  { name: 'Trash & Restore', path: '/trash', icon: Trash2 },
  { name: 'Settings & DB Seed', path: '/settings', icon: Settings },
  { name: 'Product Landing Page', path: '/landing', icon: Globe },
];
