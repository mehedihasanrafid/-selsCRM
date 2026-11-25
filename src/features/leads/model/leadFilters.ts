import type { Lead } from '../../../types';
import { isDateKey, dhakaDateKey, timestamp, shiftDate } from '../../../shared/utils/dates';
export { isDateKey, dhakaDateKey } from '../../../shared/utils/dates';

export type LeadDatePreset = 'any' | 'today' | 'week' | 'month' | 'custom';
export type LeadSort = 'newest' | 'score' | 'budget' | 'name';

export interface LeadFilters {
  search: string;
  status: string;
  source: string;
  owner: string;
  datePreset: LeadDatePreset;
  dateFrom: string;
  dateTo: string;
  sort: LeadSort;
}

export interface SavedLeadView {
  id: string;
  name: string;
  filters: LeadFilters;
}

export const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified'];
export const LEAD_SOURCES = ['Website', 'Facebook Ads', 'Referral', 'Trade Fair', 'Cold Call', 'LinkedIn', 'Partner', 'Other'];

export const DEFAULT_LEAD_FILTERS: LeadFilters = {
  search: '', status: 'All', source: 'All', owner: 'All',
  datePreset: 'any', dateFrom: '', dateTo: '', sort: 'newest',
};

export function leadDateError(filters: LeadFilters): string {
  if (filters.datePreset !== 'custom') return '';
  if (!isDateKey(filters.dateFrom) || !isDateKey(filters.dateTo)) return 'Choose a valid start and end date.';
  if (filters.dateFrom > filters.dateTo) return 'End date must be on or after the start date.';
  return '';
}

export function leadDateBounds(filters: LeadFilters, now = new Date()): [string, string] | null {
  const today = dhakaDateKey(now);
  if (filters.datePreset === 'today') return [today, today];
  if (filters.datePreset === 'week') {
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
    const start = shiftDate(today, -weekday);
    return [start, shiftDate(start, 6)];
  }
  if (filters.datePreset === 'month') {
    const last = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    last.setUTCMonth(last.getUTCMonth() + 1);
    last.setUTCDate(0);
    return [`${today.slice(0, 7)}-01`, last.toISOString().slice(0, 10)];
  }
  if (filters.datePreset === 'custom' && !leadDateError(filters)) return [filters.dateFrom, filters.dateTo];
  return null;
}

export function filterLeads(leads: Lead[], filters: LeadFilters, now = new Date()): Lead[] {
  if (leadDateError(filters)) return [];
  const bounds = leadDateBounds(filters, now);
  const query = filters.search.trim().toLowerCase();
  const phoneQuery = /^[+\d\s().-]+$/.test(query) ? query.replace(/\D/g, '') : '';
  return leads.filter((lead) => {
    const matchesSearch = !query || [lead.name, lead.company, lead.email, lead.phone]
      .some((value) => value.toLowerCase().includes(query)) ||
      (!!phoneQuery && lead.phone.replace(/\D/g, '').includes(phoneQuery));
    if (!matchesSearch || (filters.status !== 'All' && lead.status !== filters.status) ||
      (filters.source !== 'All' && lead.source !== filters.source) ||
      (filters.owner !== 'All' && lead.ownerId !== filters.owner)) return false;
    if (!bounds) return true;
    const created = dhakaDateKey(lead.created);
    return !!created && created >= bounds[0] && created <= bounds[1];
  }).sort((a, b) => {
    if (filters.sort === 'name') return a.name.localeCompare(b.name);
    if (filters.sort === 'score') return (b.leadScore || 0) - (a.leadScore || 0);
    if (filters.sort === 'budget') return (b.estimatedBudget || 0) - (a.estimatedBudget || 0);
    return (timestamp(b.created) || 0) - (timestamp(a.created) || 0);
  });
}

export function leadDateLabel(filters: LeadFilters): string {
  if (filters.datePreset === 'today') return 'Today';
  if (filters.datePreset === 'week') return 'This week (Sun–Sat)';
  if (filters.datePreset === 'month') return 'This month';
  if (filters.datePreset === 'custom') {
    const format = (key: string) => isDateKey(key)
      ? new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      : 'Choose date';
    return `${format(filters.dateFrom)} – ${format(filters.dateTo)}`;
  }
  return 'Any time';
}

export function readSavedLeadViews(raw: string | null): SavedLeadView[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter((view): view is SavedLeadView => {
      if (!view || typeof view !== 'object' || typeof view.id !== 'string' || !view.id.startsWith('saved-') ||
        seen.has(view.id) || typeof view.name !== 'string' || !view.name.trim() || view.name.length > 40) return false;
      const f = view.filters;
      if (!f || typeof f !== 'object' || typeof f.search !== 'string' || typeof f.owner !== 'string' ||
        !['All', ...LEAD_STATUSES].includes(f.status) || !['All', ...LEAD_SOURCES].includes(f.source) ||
        !['any', 'today', 'week', 'month', 'custom'].includes(f.datePreset) ||
        !['newest', 'score', 'budget', 'name'].includes(f.sort) ||
        typeof f.dateFrom !== 'string' || typeof f.dateTo !== 'string' || leadDateError(f)) return false;
      seen.add(view.id);
      return true;
    }).map((view) => ({ id: view.id, name: view.name.trim(), filters: { ...view.filters } }));
  } catch {
    return [];
  }
}
