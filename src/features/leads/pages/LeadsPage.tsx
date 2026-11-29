import { apiRequest, downloadApiFile } from '../../../services/api/apiClient';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, FileSpreadsheet, Download } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { exportToCSV } from '../../../shared/utils/formatters';
import { DEFAULT_LEAD_FILTERS, LeadFilters } from '../model/leadFilters';
import { useLeadList } from '../hooks/useLeadList';
import { useSavedLeadViews } from '../hooks/useSavedLeadViews';
import { SavedLeadViews } from '../components/SavedLeadViews';
import { LeadToolbar } from '../components/LeadToolbar';
import { LeadTable } from '../components/LeadTable';
import { LeadCards } from '../components/LeadCards';
import { LeadPagination } from '../components/LeadPagination';
import { LeadPreviewDrawer } from '../components/LeadPreviewDrawer';
import { LeadForm } from '../components/LeadForm';

export const LeadsPage: React.FC = () => {
  const {
    mode,
    visibleLeads,
    users,
    customFields,
    addLead,
    updateLead,
    deleteLead,
    qualifyLead,
    checkDuplicate,
    currentUser,
    showToast,
  } = useCRM();

  const navigate = useNavigate();

  const {
    filteredCount,
    filters,
    setFilters,
    filterDrawerOpen,
    setFilterDrawerOpen,
    draftFilters,
    setDraftFilters,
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
  } = useLeadList({
    visibleLeads,
    users,
    currentUserId: currentUser.id,
  });

  const {
    builtInViews,
    savedViews,
    activeViewId,
    setActiveViewId,
    saveViewOpen,
    setSaveViewOpen,
    viewName,
    setViewName,
    viewNameError,
    setViewNameError,
    applyView,
    handleSaveView,
    removeSavedView,
    openSaveViewModal,
  } = useSavedLeadViews({
    currentUserId: currentUser.id,
    filters,
    dateError,
    onApplyViewFilters: (viewFilters) => {
      setFilters(viewFilters);
      setCurrentPage(1);
      setSelectedIds([]);
    },
    showToast,
  });

  const updateFilters = (updates: Partial<LeadFilters>) => {
    setFilters((previous) => ({ ...previous, ...updates }));
    setActiveViewId('');
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const clearFilters = () => applyView(builtInViews[0]);

  const [previewLeadId, setPreviewLeadId] = useState<string | null>(null);
  const previewLead = visibleLeads.find((l) => l.id === previewLeadId) || null;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const handleBulkDelete = async () => {
    for (const id of selectedIds) if ((await deleteLead(id)) === false) return;
    setSelectedIds([]);
  };

  const handleExportCSV = async () => {
    if (mode === 'api') {
      try {
        const {data} = await apiRequest<{downloadUrl:string}>('/exports',{method:'POST',body:{exportType:'leads',filters}});
        await downloadApiFile(data.downloadUrl,'salesdesk_leads_export.csv');
      } catch(error) {showToast((error as Error).message,'error');}
      return;
    }
    exportToCSV(
      'salesdesk_leads_export.csv',
      filteredLeads.map((l) => ({
        ID: l.id,
        Name: l.name,
        Designation: l.designation || '',
        Company: l.company,
        Phone: l.phone,
        Email: l.email,
        Source: l.source,
        Status: l.status,
        Lead_Score: l.leadScore || 0,
        Estimated_Budget_BDT: l.estimatedBudget || 0,
        Owner: l.ownerName,
        Created: l.created,
      }))
    );
  };

  const activeViewName =
    [...builtInViews, ...savedViews].find((view) => view.id === activeViewId)?.name ||
    'Custom filters';

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Leads Management
            </h1>
            <Badge variant="primary" size="sm">
              {filteredCount} leads
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Find the right leads with saved views and focused filters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
            onClick={() => navigate('/import')}
          >
            Import
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Lead
          </Button>
        </div>
      </div>

      <Card noPadding className="p-3.5 md:p-4 space-y-4">
        <SavedLeadViews
          builtInViews={builtInViews}
          savedViews={savedViews}
          activeViewId={activeViewId}
          dateError={dateError}
          onApplyView={applyView}
          onRemoveSavedView={removeSavedView}
          onOpenSaveView={openSaveViewModal}
          saveViewOpen={saveViewOpen}
          onCloseSaveView={() => setSaveViewOpen(false)}
          viewName={viewName}
          onChangeViewName={(val) => {
            setViewName(val);
            setViewNameError('');
          }}
          viewNameError={viewNameError}
          onSaveViewSubmit={handleSaveView}
          filteredLeadsCount={filteredCount}
          filterChips={filterChips}
        />

        <LeadToolbar
          filters={filters}
          onUpdateFilters={updateFilters}
          onClearFilters={clearFilters}
          users={users}
          dateError={dateError}
          filteredLeadsCount={filteredCount}
          activeViewName={activeViewName}
          filterChips={filterChips}
          mobileFilterCount={mobileFilterCount}
          filterDrawerOpen={filterDrawerOpen}
          onOpenFilterDrawer={() => {
            setDraftFilters({ ...filters });
            setFilterDrawerOpen(true);
          }}
          onCloseFilterDrawer={() => setFilterDrawerOpen(false)}
          draftFilters={draftFilters}
          onUpdateDraftFilters={(updates) =>
            setDraftFilters((previous) => ({ ...previous, ...updates }))
          }
          onResetDraftFilters={() => setDraftFilters({ ...DEFAULT_LEAD_FILTERS })}
          draftDateError={draftDateError}
          draftCount={draftCount}
          selectedIds={selectedIds}
          onBulkQualify={async () => {
            for (const id of selectedIds) if ((await qualifyLead(id)) === false) return;
            setSelectedIds([]);
          }}
          onBulkDelete={handleBulkDelete}
          onClearSelection={() => setSelectedIds([])}
        />
      </Card>

      {filteredLeads.length === 0 && (
        <Card className="text-center py-10 space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#6558DC]/10 flex items-center justify-center text-[#6558DC]">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[#18213D]">
            {dateError ? 'Check the date range' : 'No leads match your filters'}
          </h2>
          <p className="text-sm text-[#667085] max-w-md mx-auto">
            {dateError ||
              'Try a different search, change your filters, or return to all leads.'}
          </p>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Show all leads
          </Button>
        </Card>
      )}

      {/* DESKTOP TABLE */}
      <LeadTable
        visible={filteredLeads.length > 0}
        paginatedLeads={paginatedLeads}
        selectedIds={selectedIds}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelect={handleToggleSelect}
        onPreviewLead={setPreviewLeadId}
        onDeleteLead={deleteLead}
      />

      {/* MOBILE RECORD CARDS */}
      <LeadCards paginatedLeads={paginatedLeads} />

      <LeadPagination
        filteredLeadsCount={filteredCount}
        safePage={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onChangePageSize={(size) => {
          setPageSize(size);
          setCurrentPage(1);
          setSelectedIds([]);
        }}
        onChangePage={setCurrentPage}
      />

      {/* QUICK SLIDE-OVER PREVIEW DRAWER */}
      <LeadPreviewDrawer
        previewLead={previewLead}
        onClose={() => setPreviewLeadId(null)}
        onUpdateLead={updateLead}
      />

      {/* ADD LEAD MODAL */}
      <LeadForm
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        users={users}
        currentUser={currentUser}
        customFields={customFields}
        checkDuplicate={checkDuplicate}
        onAddLead={addLead}
      />
    </div>
  );
};
