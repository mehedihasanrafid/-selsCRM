import { useState, useEffect, useMemo } from 'react';
import { Lead, User } from '../../../types';
import {
  DEFAULT_LEAD_FILTERS,
  dhakaDateKey,
  filterLeads,
  leadDateError,
  leadDateLabel,
  type LeadFilters,
} from '../model/leadFilters';

export interface LeadFilterChip {
  id: string;
  label: string;
  clear: Partial<LeadFilters>;
}

export function useLeadList(params: {
  visibleLeads: Lead[];
  users: User[];
  currentUserId: string;
}) {
  const { visibleLeads, users, currentUserId } = params;

  const [filters, setFilters] = useState<LeadFilters>({ ...DEFAULT_LEAD_FILTERS });
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<LeadFilters>({ ...DEFAULT_LEAD_FILTERS });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [today, setToday] = useState(() => dhakaDateKey(new Date()));

  useEffect(() => {
    setFilters({ ...DEFAULT_LEAD_FILTERS });
    setCurrentPage(1);
    setSelectedIds([]);
    setFilterDrawerOpen(false);
  }, [currentUserId]);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(dhakaDateKey(new Date())), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const dateError = leadDateError(filters);
  const draftDateError = leadDateError(draftFilters);
  const dateNow = new Date(`${today}T12:00:00+06:00`);

  const filteredLeads = useMemo(
    () => filterLeads(visibleLeads, filters, dateNow),
    [visibleLeads, filters, today]
  );

  const draftCount = filterDrawerOpen
    ? filterLeads(visibleLeads, draftFilters, dateNow).length
    : 0;

  const filterChips: LeadFilterChip[] = [];
  if (filters.search.trim()) {
    filterChips.push({
      id: 'search',
      label: `Search: ${filters.search.trim()}`,
      clear: { search: '' },
    });
  }
  if (filters.status !== 'All') {
    filterChips.push({
      id: 'status',
      label: `Status: ${filters.status}`,
      clear: { status: 'All' },
    });
  }
  if (filters.source !== 'All') {
    filterChips.push({
      id: 'source',
      label: `Source: ${filters.source}`,
      clear: { source: 'All' },
    });
  }
  if (filters.owner !== 'All') {
    filterChips.push({
      id: 'owner',
      label: `Owner: ${
        users.find((user) => user.id === filters.owner)?.name || 'Unavailable owner'
      }`,
      clear: { owner: 'All' },
    });
  }
  if (filters.datePreset !== 'any') {
    filterChips.push({
      id: 'date',
      label: `Created: ${leadDateLabel(filters)}`,
      clear: { datePreset: 'any', dateFrom: '', dateTo: '' },
    });
  }

  const mobileFilterCount = filterChips.filter((chip) => chip.id !== 'search').length;

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeads = filteredLeads.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleToggleSelectAll = () => {
    if (paginatedLeads.every((lead) => selectedIds.includes(lead.id))) {
      setSelectedIds((previous) =>
        previous.filter((id) => !paginatedLeads.some((lead) => lead.id === id))
      );
    } else {
      setSelectedIds((previous) =>
        Array.from(new Set([...previous, ...paginatedLeads.map((lead) => lead.id)]))
      );
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return {
    filters,
    setFilters,
    filterDrawerOpen,
    setFilterDrawerOpen,
    draftFilters,
    setDraftFilters,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    selectedIds,
    setSelectedIds,
    dateError,
    draftDateError,
    filteredLeads,
    draftCount,
    filterChips,
    mobileFilterCount,
    totalPages,
    safePage,
    paginatedLeads,
    handleToggleSelectAll,
    handleToggleSelect,
  };
}
