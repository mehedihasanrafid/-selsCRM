import React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '../../../shared/ui';
import { User } from '../../../types';
import {
  DEFAULT_LEAD_FILTERS,
  LeadFilters,
  SavedLeadView,
} from '../model/leadFilters';
import { LeadFilterChip } from '../hooks/useLeadList';
import { LeadFilterControls } from './LeadFilterControls';
import { LeadViewOverlay } from './LeadViewOverlay';

interface LeadToolbarProps {
  filters: LeadFilters;
  onUpdateFilters: (updates: Partial<LeadFilters>) => void;
  onClearFilters: () => void;
  users: User[];
  dateError: string;
  filteredLeadsCount: number;
  activeViewName: string;
  filterChips: LeadFilterChip[];
  mobileFilterCount: number;
  filterDrawerOpen: boolean;
  onOpenFilterDrawer: () => void;
  onCloseFilterDrawer: () => void;
  draftFilters: LeadFilters;
  onUpdateDraftFilters: (updates: Partial<LeadFilters>) => void;
  onResetDraftFilters: () => void;
  draftDateError: string;
  draftCount: number;
  selectedIds: string[];
  onBulkQualify: () => void;
  onBulkDelete: () => void;
  onClearSelection: () => void;
}

export const LeadToolbar: React.FC<LeadToolbarProps> = ({
  filters,
  onUpdateFilters,
  onClearFilters,
  users,
  dateError,
  filteredLeadsCount,
  activeViewName,
  filterChips,
  mobileFilterCount,
  filterDrawerOpen,
  onOpenFilterDrawer,
  onCloseFilterDrawer,
  draftFilters,
  onUpdateDraftFilters,
  onResetDraftFilters,
  draftDateError,
  draftCount,
  selectedIds,
  onBulkQualify,
  onBulkDelete,
  onClearSelection,
}) => {
  return (
    <>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search leads"
            value={filters.search}
            onChange={(event) => onUpdateFilters({ search: event.target.value })}
            placeholder="Search name, phone, email or company"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC] focus:ring-1 focus:ring-[#6558DC]"
          />
        </div>
        <Button
          variant="outline"
          className="md:hidden shrink-0 h-10"
          icon={<SlidersHorizontal className="w-4 h-4" />}
          aria-haspopup="dialog"
          aria-expanded={filterDrawerOpen}
          aria-controls="lead-filter-drawer-title"
          onClick={onOpenFilterDrawer}
        >
          Filters
          {mobileFilterCount > 0 && (
            <span className="rounded-full bg-[#6558DC] text-white px-1.5 text-[10px] font-bold">
              {mobileFilterCount}
            </span>
          )}
        </Button>
      </div>

      <div className="hidden md:block">
        <LeadFilterControls
          filters={filters}
          onChange={onUpdateFilters}
          users={users}
          idPrefix="desktop-leads"
          error={dateError}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <p role="status" aria-live="polite" aria-atomic="true" className="text-[#667085] mr-1">
          <span className="font-semibold text-[#18213D]">
            {filteredLeadsCount.toLocaleString()}{' '}
            {filteredLeadsCount === 1 ? 'lead' : 'leads'}
          </span>
          {' · '}
          {activeViewName}
        </p>
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-label={`Remove ${chip.label}`}
            title={`Remove ${chip.label}`}
            onClick={() => onUpdateFilters(chip.clear)}
            className="inline-flex max-w-full items-center gap-1.5 px-2 py-1 rounded-full border border-[#6558DC]/20 bg-[#6558DC]/5 text-[#6558DC] hover:bg-[#6558DC]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]"
          >
            <span className="truncate max-w-[240px]">{chip.label}</span>
            <X className="w-3 h-3 shrink-0" aria-hidden="true" />
          </button>
        ))}
        {(filterChips.length > 0 || filters.sort !== 'newest') && (
          <button
            type="button"
            onClick={onClearFilters}
            className="font-semibold text-[#6558DC] px-1 py-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC] rounded"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#DCE1EE] flex items-center justify-between bg-[#6558DC]/5 px-3 py-2 rounded-[5px] text-xs">
          <span className="font-bold text-[#6558DC]">
            {selectedIds.length} lead(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="success" onClick={onBulkQualify}>
              Bulk Qualify
            </Button>
            <Button size="sm" variant="danger" onClick={onBulkDelete}>
              Move to Trash
            </Button>
            <Button size="sm" variant="outline" onClick={onClearSelection}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <LeadViewOverlay
        open={filterDrawerOpen}
        onClose={onCloseFilterDrawer}
        drawer
        id="lead-filter-drawer"
        title="Filter leads"
        description="Choose filters, then apply them to your lead list."
        footer={
          <>
            <Button variant="outline" onClick={onResetDraftFilters}>
              Reset
            </Button>
            <Button
              disabled={!!draftDateError}
              onClick={() => {
                if (JSON.stringify(draftFilters) !== JSON.stringify(filters)) {
                  onUpdateFilters(draftFilters);
                }
                onCloseFilterDrawer();
              }}
            >
              Show {draftCount} {draftCount === 1 ? 'lead' : 'leads'}
            </Button>
          </>
        }
      >
        <LeadFilterControls
          filters={draftFilters}
          onChange={onUpdateDraftFilters}
          users={users}
          idPrefix="mobile-leads"
          error={draftDateError}
        />
      </LeadViewOverlay>
    </>
  );
};
