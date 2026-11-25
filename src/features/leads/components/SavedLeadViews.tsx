import React from 'react';
import { Bookmark, BookmarkPlus, X } from 'lucide-react';
import { Button, TextInput } from '../../../shared/ui';
import { SavedLeadView } from '../model/leadFilters';
import { LeadFilterChip } from '../hooks/useLeadList';
import { LeadViewOverlay } from './LeadViewOverlay';

interface SavedLeadViewsProps {
  builtInViews: SavedLeadView[];
  savedViews: SavedLeadView[];
  activeViewId: string;
  dateError: string;
  onApplyView: (view: SavedLeadView) => void;
  onRemoveSavedView: (viewId: string) => void;
  onOpenSaveView: () => void;
  saveViewOpen: boolean;
  onCloseSaveView: () => void;
  viewName: string;
  onChangeViewName: (name: string) => void;
  viewNameError: string;
  onSaveViewSubmit: (event: React.FormEvent) => void;
  filteredLeadsCount: number;
  filterChips: LeadFilterChip[];
}

export const SavedLeadViews: React.FC<SavedLeadViewsProps> = ({
  builtInViews,
  savedViews,
  activeViewId,
  dateError,
  onApplyView,
  onRemoveSavedView,
  onOpenSaveView,
  saveViewOpen,
  onCloseSaveView,
  viewName,
  onChangeViewName,
  viewNameError,
  onSaveViewSubmit,
  filteredLeadsCount,
  filterChips,
}) => {
  return (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <Bookmark
          className="hidden sm:block w-4 h-4 text-[#6558DC] shrink-0"
          aria-hidden="true"
        />
        <div
          role="group"
          aria-label="Lead views"
          className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto pb-1"
        >
          {builtInViews.map((view) => (
            <button
              key={view.id}
              type="button"
              aria-pressed={activeViewId === view.id}
              onClick={() => onApplyView(view)}
              className={`shrink-0 px-3 py-2 text-xs font-semibold rounded-[5px] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC] ${
                activeViewId === view.id
                  ? 'bg-[#6558DC] border-[#6558DC] text-white'
                  : 'bg-white border-[#DCE1EE] text-[#667085] hover:bg-[#F6F7FC]'
              }`}
            >
              {view.name}
            </button>
          ))}
          {savedViews.map((view) => (
            <div
              key={view.id}
              className={`shrink-0 inline-flex items-center rounded-[5px] border ${
                activeViewId === view.id
                  ? 'bg-[#6558DC]/10 border-[#6558DC]/40 text-[#6558DC]'
                  : 'border-[#DCE1EE] text-[#667085]'
              }`}
            >
              <button
                type="button"
                aria-pressed={activeViewId === view.id}
                onClick={() => onApplyView(view)}
                className="px-3 py-2 text-xs font-semibold rounded-l-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC] whitespace-nowrap"
              >
                {view.name}
              </button>
              <button
                type="button"
                aria-label={`Remove saved view ${view.name}`}
                title="Remove saved view"
                onClick={() => onRemoveSavedView(view.id)}
                className="p-2 rounded-r-[5px] hover:bg-[#DB5867]/10 hover:text-[#DB5867] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="shrink-0"
          icon={<BookmarkPlus className="w-3.5 h-3.5" />}
          disabled={!!dateError}
          onClick={onOpenSaveView}
        >
          Save view
        </Button>
      </div>

      <LeadViewOverlay
        open={saveViewOpen}
        onClose={onCloseSaveView}
        id="save-lead-view"
        title="Save lead view"
        description="Keep your search, filters and sort order together for quick access in this browser."
        footer={
          <>
            <Button variant="outline" onClick={onCloseSaveView}>
              Cancel
            </Button>
            <Button type="submit" form="save-lead-view-form">
              Save view
            </Button>
          </>
        }
      >
        <form id="save-lead-view-form" onSubmit={onSaveViewSubmit} className="space-y-4">
          <TextInput
            id="lead-view-name"
            label="View name"
            placeholder="e.g. Qualified website leads"
            maxLength={40}
            required
            value={viewName}
            aria-invalid={!!viewNameError}
            aria-describedby={viewNameError ? 'lead-view-name-error' : undefined}
            onChange={(event) => onChangeViewName(event.target.value)}
          />
          {viewNameError && (
            <p id="lead-view-name-error" role="alert" className="text-xs text-[#DB5867]">
              {viewNameError}
            </p>
          )}
          <div className="bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] p-3 text-xs text-[#667085] space-y-2">
            <p className="font-semibold text-[#18213D]">
              {filteredLeadsCount} matching leads
            </p>
            <p>
              {filterChips.length
                ? filterChips.map((chip) => chip.label).join(' · ')
                : 'All leads, with your selected sort order.'}
            </p>
            <p>Relative dates, such as Today, update automatically.</p>
          </div>
        </form>
      </LeadViewOverlay>
    </>
  );
};
