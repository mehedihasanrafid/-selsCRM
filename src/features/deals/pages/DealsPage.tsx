import {useServerList} from '../../../shared/hooks/useServerList';
import {Card} from '../../../shared/ui';
import React, { useState } from 'react';
import {
  Kanban as KanbanIcon,
  List as ListIcon,
  Plus,
  Download,
  Search,
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Button } from '../../../shared/ui';
import { formatBDT, exportToCSV } from '../../../shared/utils/formatters';
import { Deal, LossOrUnqualifyReason } from '../../../types';
import { DealPipelineSummary } from '../components/DealPipelineSummary';
import { DealKanbanBoard } from '../components/DealKanbanBoard';
import { DealListTable } from '../components/DealListTable';
import { DealFormModal } from '../components/DealFormModal';
import { DealCloseModals } from '../components/DealCloseModals';

export const DealsPage: React.FC = () => {
  const {
    mode,
    visibleDeals,
    pipelines,
    users,
    companies,
    contacts,
    customFields,
    moveDealStage,
    markDealWon,
    markDealLost,
    addDeal,
    deleteDeal,
    logActivity,
    currentUser,
  } = useCRM();

  const [currentPipelineId, setCurrentPipelineId] = useState(pipelines[0]?.id || '');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDealStage, setNewDealStage] = useState('stage-new');
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [isWonModalOpen, setIsWonModalOpen] = useState(false);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [lossReason, setLossReason] = useState<LossOrUnqualifyReason>('Price');

  const activePipeline =
    pipelines.find((p) => p.id === currentPipelineId) || pipelines[0];

  const demoDeals = visibleDeals.filter((d) => {
    const matchesPipe = d.pipelineId === activePipeline?.id;
    const matchesOwner = ownerFilter === 'All' || d.ownerId === ownerFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.companyName.toLowerCase().includes(q) ||
      d.contactName.toLowerCase().includes(q);
    return matchesPipe && matchesOwner && matchesSearch;
  });

  const list = useServerList('deals',{pipelineId:activePipeline?.id || '',owner:ownerFilter,search:searchQuery},demoDeals);
  const filteredDeals = list.rows;
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  if (!activePipeline) return <Card>No pipeline configured. An administrator can create one in Pipelines.</Card>;

  // Pipeline Summary KPIs
  const totalPipelineValue = mode === 'api' ? Number((list.meta.pipelineSummary as any)?.totalValue || 0) : filteredDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedForecastValue = mode === 'api' ? Number((list.meta.pipelineSummary as any)?.weightedForecastValue || 0) : filteredDeals.reduce((sum, d) => {
    const st = activePipeline.stages.find((s) => s.id === d.stageId);
    const prob = d.probability ?? st?.probability ?? 50;
    return sum + (d.value * prob) / 100;
  }, 0);
  const wonValue = mode === 'api' ? Number((list.meta.pipelineSummary as any)?.wonValue || 0) : filteredDeals
    .filter((d) => activePipeline.stages.find((s) => s.id === d.stageId)?.isWon)
    .reduce((sum, d) => sum + d.value, 0);
  const avgDealSize =
    mode === 'api' ? Number((list.meta.pipelineSummary as any)?.avgDealSize || 0) : filteredDeals.length > 0
      ? Math.round(totalPipelineValue / filteredDeals.length)
      : 0;



  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.setData('text/plain', dealId);
    setDraggedDealId(dealId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain') || draggedDealId;
    if (!dealId) return;

    await handleStageChange(dealId, targetStageId);
    setDraggedDealId(null);
  };

  const handleStageChange = async (dealId: string, targetStageId: string) => {
    const deal = filteredDeals.find((d) => d.id === dealId);
    if (!deal || deal.stageId === targetStageId) return;

    const targetStage = activePipeline.stages.find((s) => s.id === targetStageId);
    if (targetStage?.isWon) {
      setDealToClose(deal);
      setIsWonModalOpen(true);
    } else if (targetStage?.isLost) {
      setDealToClose(deal);
      setIsLostModalOpen(true);
    } else {
      if (!(await moveDealStage(dealId, targetStageId)).success) return;
    }

    setDraggedDealId(null);
  };

  const handleConfirmWon = async () => {
    if (dealToClose) {
      if ((await markDealWon(dealToClose.id)) === false) return;
      if ((await logActivity({
        type: 'stage_change',
        title: `Deal Won: ${dealToClose.title}`,
        description: `Marked as Won for ${formatBDT(dealToClose.value)} by ${currentUser.name}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'deal', id: dealToClose.id, title: dealToClose.title },
      })) === false) return;
    }
    setIsWonModalOpen(false);
    setDealToClose(null);
  };

  const handleConfirmLost = async () => {
    if (dealToClose) {
      if ((await markDealLost(dealToClose.id, lossReason)) === false) return;
      if ((await logActivity({
        type: 'stage_change',
        title: `Deal Lost: ${dealToClose.title} (${lossReason})`,
        description: `Marked Lost due to reason: ${lossReason}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'deal', id: dealToClose.id, title: dealToClose.title },
      })) === false) return;
    }
    setIsLostModalOpen(false);
    setDealToClose(null);
  };

  return (
    <div className="space-y-4 max-w-[1400px] mx-auto">
      {/* Top Header & Pipeline Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            Deals — Pipeline
          </h1>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#667085] font-medium">Pipeline:</span>
            <select
              value={currentPipelineId}
              onChange={(e) => setCurrentPipelineId(e.target.value)}
              className="bg-white border border-[#DCE1EE] rounded-[5px] px-2.5 py-1.5 text-xs font-bold text-[#18213D] shadow-2xs cursor-pointer focus:outline-none"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#667085] font-medium">Owner:</span>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="bg-white border border-[#DCE1EE] rounded-[5px] px-2.5 py-1.5 text-xs font-semibold text-[#18213D] shadow-2xs cursor-pointer focus:outline-none"
            >
              <option value="All">All Owners</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View Switcher, Search, Export & Add Deal Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 text-[#667085] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter deals..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#DCE1EE] rounded-[5px]"
            />
          </div>

          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] p-0.5 shadow-2xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#6558DC] text-white'
                  : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              <KanbanIcon className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#6558DC] text-white'
                  : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>

          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => mode === 'api' ? list.exportRows() :
              exportToCSV(
                'salesdesk_deals.csv',
                filteredDeals.map((d) => ({
                  Title: d.title,
                  Company: d.companyName,
                  Contact: d.contactName,
                  Stage:
                    activePipeline.stages.find((s) => s.id === d.stageId)?.name ||
                    d.stageId,
                  Value_BDT: d.value,
                  Probability_Pct: d.probability || 50,
                  Expected_Close: d.expectedClose,
                  Owner: d.ownerName,
                }))
              )
            }
          >
            Export CSV
          </Button>

          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setNewDealStage(activePipeline.stages[0]?.id || 'stage-new');
              setIsAddModalOpen(true);
            }}
          >
            Add Deal
          </Button>
        </div>
      </div>

      {/* PIPELINE SUMMARY METRICS STRIP */}
      <DealPipelineSummary
        totalPipelineValue={totalPipelineValue}
        weightedForecastValue={weightedForecastValue}
        wonValue={wonValue}
        avgDealSize={avgDealSize}
        filteredDealsCount={list.total}
      />

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (
        <DealKanbanBoard stageSummaries={mode === 'api' ? list.meta.stageSummaries as any : undefined}
          activePipeline={activePipeline}
          filteredDeals={filteredDeals}
          onStageChange={handleStageChange}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onQuickAddDealToStage={(stageId) => {
            setNewDealStage(stageId);
            setIsAddModalOpen(true);
          }}
        />
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <DealListTable
          filteredDeals={filteredDeals}
          activePipeline={activePipeline}
          onDeleteDeal={deleteDeal}
        />
      )}

      {/* MARK WON / LOST MODALS */}
      <DealCloseModals
        dealToClose={dealToClose}
        isWonModalOpen={isWonModalOpen}
        onCloseWonModal={() => setIsWonModalOpen(false)}
        onConfirmWon={handleConfirmWon}
        isLostModalOpen={isLostModalOpen}
        onCloseLostModal={() => setIsLostModalOpen(false)}
        lossReason={lossReason}
        onChangeLossReason={setLossReason}
        onConfirmLost={handleConfirmLost}
      />

      {/* ADD DEAL MODAL */}
      {list.controls}
      <DealFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activePipeline={activePipeline}
        initialStageId={newDealStage}
        companies={companies}
        contacts={contacts}
        customFields={customFields}
        currentUser={currentUser}
        onAddDeal={addDeal}
      />
    </div>
  );
};
