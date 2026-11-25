import {
  DEFAULT_LEAD_FILTERS,
  readSavedLeadViews,
  type SavedLeadView,
} from './leadFilters';

export { readSavedLeadViews };

export function getSavedLeadViewsStorageKey(userId: string): string {
  return `salesdesk_v2_lead_views:${userId}`;
}

export function getBuiltInLeadViews(currentUserId: string): SavedLeadView[] {
  return [
    { id: 'all', name: 'All Leads', filters: { ...DEFAULT_LEAD_FILTERS } },
    { id: 'mine', name: 'My Leads', filters: { ...DEFAULT_LEAD_FILTERS, owner: currentUserId } },
    { id: 'new', name: 'New Leads', filters: { ...DEFAULT_LEAD_FILTERS, status: 'New' } },
    { id: 'website', name: 'Website Leads', filters: { ...DEFAULT_LEAD_FILTERS, source: 'Website' } },
  ];
}

export function loadSavedLeadViews(storageKey: string): SavedLeadView[] {
  try {
    return readSavedLeadViews(localStorage.getItem(storageKey));
  } catch {
    return [];
  }
}

export function saveLeadViewsToStorage(storageKey: string, views: SavedLeadView[]): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(views));
    return true;
  } catch {
    return false;
  }
}
