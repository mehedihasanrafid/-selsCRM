import React, { useState } from 'react';
import {
  Kanban as KanbanIcon,
  List as ListIcon,
  Plus,
  Filter,
  DollarSign,
  Calendar,
  Building,
  User,
  MoreVertical,
  CheckCircle,
  XCircle,
  FileText,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import { formatBDT, formatDate } from '../utils/formatters';
import { Deal, DealStage } from '../types';

export const DealsView: React.FC = () => {
  const {
    visibleDeals,
    pipelines,
    moveDealStage,
    markDealWon,
    markDealLost,
    addDeal,
    users,
    companies,
    contacts,
    logActivity,
    currentUser,
  } = useCRM();

  const [currentPipelineId, setCurrentPipelineId] = useState(pipelines[0].id);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [isWonModalOpen, setIsWonModalOpen] = useState(false);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [lossReason, setLossReason] = useState<Deal['lossReason']>('Price');

  // Form State for new Deal
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealCompany, setNewDealCompany] = useState(companies[0]?.name || 'Apex Industries Ltd.');
  const [newDealContact, setNewDealContact] = useState(contacts[0]?.name || 'Tanvir Hasan');
  const [newDealValue, setNewDealValue] = useState(1500000);
  const [newDealStage, setNewDealStage] = useState('stage-new');
  const [newDealCloseDate, setNewDealCloseDate] = useState('2026-12-15');

  const activePipeline = pipelines.find(p => p.id === currentPipelineId) || pipelines[0];

  // Drag and drop state
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.setData('text/plain', dealId);
    setDraggedDealId(dealId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain') || draggedDealId;
    if (!dealId) return;

    const deal = visibleDeals.find(d => d.id === dealId);
    if (!deal) return;

    const targetStage = activePipeline.stages.find(s => s.id === targetStageId);
    if (targetStage?.isWon) {
      setDealToClose(deal);
      setIsWonModalOpen(true);
    } else if (targetStage?.isLost) {
      setDealToClose(deal);
      setIsLostModalOpen(true);
    } else {
      moveDealStage(dealId, targetStageId);
    }

    setDraggedDealId(null);
  };

  const handleConfirmWon = () => {
    if (dealToClose) {
      markDealWon(dealToClose.id);
      logActivity({
        type: 'stage_change',
        title: `Deal Won: ${dealToClose.title}`,
        description: `Marked as Won for ${formatBDT(dealToClose.value)}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'deal', id: dealToClose.id, title: dealToClose.title },
      });
    }
    setIsWonModalOpen(false);
    setDealToClose(null);
  };

  const handleConfirmLost = () => {
    if (dealToClose) {
      markDealLost(dealToClose.id, lossReason);
      logActivity({
        type: 'stage_change',
        title: `Deal Lost: ${dealToClose.title}`,
        description: `Lost due to reason: ${lossReason}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'deal', id: dealToClose.id, title: dealToClose.title },
      });
    }
    setIsLostModalOpen(false);
    setDealToClose(null);
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle.trim()) return;

    addDeal({
      title: newDealTitle,
      pipelineId: currentPipelineId,
      stageId: newDealStage,
      companyId: 'comp-1',
      companyName: newDealCompany,
      contactId: 'cnt-1',
      contactName: newDealContact,
      value: Number(newDealValue),
      expectedClose: newDealCloseDate,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
    });

    setIsAddModalOpen(false);
    setNewDealTitle('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Pipeline Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Deals — Pipeline</h1>
            <select
              value={currentPipelineId}
              onChange={e => setCurrentPipelineId(e.target.value)}
              className="bg-white border border-[#DCE1EE] rounded-[5px] px-2.5 py-1 text-xs font-semibold text-[#18213D] shadow-2xs cursor-pointer focus:outline-none"
            >
              {pipelines.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Track deal stages, projected close dates, and contract value in Bangladeshi Taka.
          </p>
        </div>

        {/* View Switcher & Add Deal Button */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-[#DCE1EE] rounded-[5px] p-0.5 shadow-2xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
                viewMode === 'kanban' ? 'bg-[#6558DC] text-white' : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              <KanbanIcon className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-[#6558DC] text-white' : 'text-[#667085] hover:text-[#18213D]'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>

          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Deal
          </Button>
        </div>
      </div>

      {/* KANBAN BOARD VIEW (D18) */}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-6">
          <div className="flex gap-4 min-w-[1100px]">
            {activePipeline.stages.map(stage => {
              const stageDeals = visibleDeals.filter(d => d.stageId === stage.id);
              const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);

              return (
                <div
                  key={stage.id}
                  onDragOver={handleDragOver}
                  onDrop={e => handleDrop(e, stage.id)}
                  className="flex-1 min-w-[220px] bg-[#F0F2FA]/70 rounded-[6px] border border-[#DCE1EE] p-3 flex flex-col max-h-[calc(100vh-210px)]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#DCE1EE]">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#18213D]">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: stage.color }}
                        />
                        {stage.name} ({stageDeals.length})
                      </div>
                      <div className="text-[11px] font-semibold text-[#667085] mt-0.5">
                        {formatBDT(stageTotal)}
                      </div>
                    </div>
                  </div>

                  {/* Deals Container */}
                  <div className="space-y-2.5 overflow-y-auto flex-1 pr-1">
                    {stageDeals.map(deal => (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={e => handleDragStart(e, deal.id)}
                        onClick={() => setSelectedDeal(deal)}
                        className="bg-white border border-[#DCE1EE] hover:border-[#6558DC] rounded-[5px] p-3 shadow-xs cursor-grab active:cursor-grabbing transition-all space-y-2"
                      >
                        <h4 className="text-xs font-bold text-[#18213D] leading-snug line-clamp-2">
                          {deal.title}
                        </h4>

                        <div className="flex items-center gap-1.5 text-[11px] text-[#667085]">
                          <Building className="w-3 h-3 text-[#667085]" />
                          <span className="truncate">{deal.companyName}</span>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-[#F0F2FA] text-xs">
                          <span className="font-bold text-[#18213D]">{formatBDT(deal.value)}</span>
                          <span className="text-[10px] text-[#667085]">{formatDate(deal.expectedClose)}</span>
                        </div>

                        {deal.lossReason && (
                          <div className="text-[10px] text-[#DB5867] bg-[#DB5867]/10 px-1.5 py-0.5 rounded font-medium">
                            Reason: {deal.lossReason}
                          </div>
                        )}
                      </div>
                    ))}

                    {stageDeals.length === 0 && (
                      <div className="h-20 border-2 border-dashed border-[#DCE1EE] rounded-[5px] flex items-center justify-center text-[11px] text-[#667085]">
                        Drop deal here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LIST VIEW (D19) */}
      {viewMode === 'list' && (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Deal Title</th>
                  <th className="py-2.5 px-3 font-semibold">Company</th>
                  <th className="py-2.5 px-3 font-semibold">Stage</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Value (BDT)</th>
                  <th className="py-2.5 px-3 font-semibold">Owner</th>
                  <th className="py-2.5 px-3 font-semibold">Close Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {visibleDeals.map(d => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedDeal(d)}
                    className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-semibold text-[#18213D]">{d.title}</td>
                    <td className="py-3 px-3 text-[#667085]">{d.companyName}</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2 py-0.5 rounded font-semibold text-[11px] bg-[#6558DC]/10 text-[#6558DC]">
                        {activePipeline.stages.find(s => s.id === d.stageId)?.name || d.stageId}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#18213D]">{formatBDT(d.value)}</td>
                    <td className="py-3 px-3 text-[#18213D] font-medium">{d.ownerName}</td>
                    <td className="py-3 px-3 text-[#667085]">{formatDate(d.expectedClose)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* DEAL DETAIL MODAL / DRAWER (D20) */}
      {selectedDeal && (
        <Modal
          isOpen={!!selectedDeal}
          onClose={() => setSelectedDeal(null)}
          title={selectedDeal.title}
          description={`${selectedDeal.companyName} · Owner: ${selectedDeal.ownerName}`}
          maxWidth="lg"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-[#F0F2FA] rounded-[6px]">
              <div>
                <span className="text-[11px] text-[#667085] block">Contract Value</span>
                <span className="text-xl font-bold text-[#18213D]">{formatBDT(selectedDeal.value)}</span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-[#667085] block">Target Close Date</span>
                <span className="text-xs font-semibold text-[#18213D]">{formatDate(selectedDeal.expectedClose)}</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="success"
                className="flex-1"
                onClick={() => {
                  setDealToClose(selectedDeal);
                  setIsWonModalOpen(true);
                }}
              >
                Mark Won
              </Button>
              <Button
                size="sm"
                variant="danger"
                className="flex-1"
                onClick={() => {
                  setDealToClose(selectedDeal);
                  setIsLostModalOpen(true);
                }}
              >
                Mark Lost
              </Button>
            </div>

            {/* Stage Progress Tracker */}
            <div className="pt-2 border-t border-[#DCE1EE]">
              <span className="text-xs font-bold text-[#18213D] block mb-2">Stage Progression</span>
              <div className="flex items-center gap-1">
                {activePipeline.stages.map((s, idx) => {
                  const isCurrent = s.id === selectedDeal.stageId;
                  return (
                    <button
                      key={s.id}
                      onClick={() => moveDealStage(selectedDeal.id, s.id)}
                      className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded text-center truncate transition-colors ${
                        isCurrent
                          ? 'bg-[#6558DC] text-white shadow-xs'
                          : 'bg-[#F0F2FA] text-[#667085] hover:bg-[#E4E8F4]'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deal Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#DCE1EE]">
              <div>
                <span className="text-[#667085] block">Associated Company</span>
                <span className="font-semibold text-[#18213D]">{selectedDeal.companyName}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Primary Contact</span>
                <span className="font-semibold text-[#18213D]">{selectedDeal.contactName}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Pipeline</span>
                <span className="font-semibold text-[#18213D]">{activePipeline.name}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Created Date</span>
                <span className="font-semibold text-[#18213D]">{formatDate(selectedDeal.created)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#DCE1EE]">
              <Button variant="outline" onClick={() => setSelectedDeal(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MARK WON MODAL (I07) */}
      <Modal
        isOpen={isWonModalOpen}
        onClose={() => setIsWonModalOpen(false)}
        title="Confirm Deal Won!"
        description="This action will record revenue and update salesperson targets."
      >
        <div className="space-y-4">
          <p className="text-xs text-[#18213D]">
            Are you sure you want to close <strong>{dealToClose?.title}</strong> as Won for{' '}
            <strong>{formatBDT(dealToClose?.value || 0)}</strong>?
          </p>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsWonModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="success" onClick={handleConfirmWon}>
              Confirm Won
            </Button>
          </div>
        </div>
      </Modal>

      {/* MARK LOST MODAL (I08) */}
      <Modal
        isOpen={isLostModalOpen}
        onClose={() => setIsLostModalOpen(false)}
        title="Mark Deal as Lost"
        description="A disqualification loss reason is mandatory per business rules."
      >
        <div className="space-y-4">
          <Select
            label="Loss Reason *"
            value={lossReason}
            onChange={e => setLossReason(e.target.value as any)}
          >
            <option value="Price">Price Too High</option>
            <option value="Competitor">Chose Competitor</option>
            <option value="No Budget">No Budget Approved</option>
            <option value="No Response">Client Went Silent</option>
            <option value="Other">Other Reason</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsLostModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmLost}>
              Confirm Lost
            </Button>
          </div>
        </div>
      </Modal>

      {/* ADD DEAL MODAL (D21) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Deal"
        description="Create a deal and place it into your sales pipeline."
      >
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <TextInput
            label="Deal Title *"
            value={newDealTitle}
            onChange={e => setNewDealTitle(e.target.value)}
            placeholder="e.g. Apex ERP Implementation"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Company Name"
              value={newDealCompany}
              onChange={e => setNewDealCompany(e.target.value)}
              placeholder="e.g. Apex Industries Ltd."
            />
            <TextInput
              label="Contact Person"
              value={newDealContact}
              onChange={e => setNewDealContact(e.target.value)}
              placeholder="e.g. Tanvir Hasan"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Deal Value (BDT ৳) *"
              type="number"
              value={newDealValue}
              onChange={e => setNewDealValue(Number(e.target.value))}
              required
            />
            <TextInput
              label="Expected Close Date"
              type="date"
              value={newDealCloseDate}
              onChange={e => setNewDealCloseDate(e.target.value)}
            />
          </div>

          <Select
            label="Initial Stage"
            value={newDealStage}
            onChange={e => setNewDealStage(e.target.value)}
          >
            {activePipeline.stages.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Deal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
