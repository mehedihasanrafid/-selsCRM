import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Kanban as KanbanIcon,
  List as ListIcon,
  Plus,
  Building,
  CheckCircle,
  XCircle,
  FileText,
  Clock,
  Download,
  Trash2,
  Edit,
  Lock,
  Phone,
  GitCommit,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  CustomFieldsFormSection,
  AttachmentManager,
  PermissionDenied,
} from '../components/common/UIComponents';
import { formatBDT, formatDate, formatDateTime, exportToCSV } from '../utils/formatters';
import { Deal, LossOrUnqualifyReason } from '../types';

// --- D18 & D19: DEALS KANBAN & LIST VIEW ---
export const DealsView: React.FC = () => {
  const {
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

  const navigate = useNavigate();
  const [currentPipelineId, setCurrentPipelineId] = useState(pipelines[0].id);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [ownerFilter, setOwnerFilter] = useState('All');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [isWonModalOpen, setIsWonModalOpen] = useState(false);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [lossReason, setLossReason] = useState<LossOrUnqualifyReason>('Price');

  // Add Deal Form (D21)
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealCompany, setNewDealCompany] = useState(
    companies[0]?.name || 'Apex Industries Ltd.'
  );
  const [newDealContact, setNewDealContact] = useState(contacts[0]?.name || 'Tanvir Hasan');
  const [newDealValue, setNewDealValue] = useState(1200000);
  const [newDealStage, setNewDealStage] = useState('stage-new');
  const [newDealCloseDate, setNewDealCloseDate] = useState('2026-12-15');
  const [newDealCustomFields, setNewDealCustomFields] = useState<Record<string, any>>({});

  const activePipeline = pipelines.find((p) => p.id === currentPipelineId) || pipelines[0];

  const filteredDeals = visibleDeals.filter(
    (d) =>
      d.pipelineId === activePipeline.id &&
      (ownerFilter === 'All' || d.ownerId === ownerFilter)
  );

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

    const deal = visibleDeals.find((d) => d.id === dealId);
    if (!deal || deal.stageId === targetStageId) return;

    // Check closed stage reopening restriction before opening modal
    const currentStage = activePipeline.stages.find((s) => s.id === deal.stageId);
    if ((currentStage?.isWon || currentStage?.isLost) && currentUser.role !== 'admin') {
      moveDealStage(dealId, targetStageId); // triggers error toast
      setDraggedDealId(null);
      return;
    }

    const targetStage = activePipeline.stages.find((s) => s.id === targetStageId);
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
        description: `Marked as Won for ${formatBDT(dealToClose.value)} by ${currentUser.name}`,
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
        title: `Deal Lost: ${dealToClose.title} (${lossReason})`,
        description: `Marked Lost due to mandatory reason: ${lossReason}`,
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
      pipelineId: activePipeline.id,
      stageId: newDealStage || activePipeline.stages[0].id,
      companyId: 'comp-1',
      companyName: newDealCompany,
      contactId: 'cnt-1',
      contactName: newDealContact,
      value: Number(newDealValue),
      expectedClose: newDealCloseDate,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      customFields: newDealCustomFields,
    });

    setIsAddModalOpen(false);
    setNewDealTitle('');
    setNewDealCustomFields({});
  };

  const getHeaderTint = (stageName: string, isWon?: boolean, isLost?: boolean) => {
    if (isWon) return 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]';
    if (isLost) return 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]';
    if (stageName.includes('New')) return 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4338CA]';
    if (stageName.includes('Contacted')) return 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]';
    if (stageName.includes('Proposal')) return 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]';
    return 'bg-[#CCFBF1] border-[#99F6E4] text-[#0F766E]';
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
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

        {/* View Switcher, Export & Add Deal Button */}
        <div className="flex flex-wrap items-center gap-2">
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
              <span>Kanban (D18)</span>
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
              <span>List (D19)</span>
            </button>
          </div>

          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() =>
              exportToCSV(
                'salesdesk_deals.csv',
                filteredDeals.map((d) => ({
                  Title: d.title,
                  Company: d.companyName,
                  Contact: d.contactName,
                  Stage:
                    activePipeline.stages.find((s) => s.id === d.stageId)?.name || d.stageId,
                  Value_BDT: d.value,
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

      {/* KANBAN BOARD VIEW (D18 — Matching Screen 3 of Design Board) */}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3.5 min-w-[1120px]">
            {activePipeline.stages.map((stage) => {
              const stageDeals = filteredDeals.filter((d) => d.stageId === stage.id);
              const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);
              const tintClass = getHeaderTint(stage.name, stage.isWon, stage.isLost);

              return (
                <div
                  key={stage.id}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, stage.id)}
                  className="flex-1 min-w-[185px] bg-[#F0F2FA]/70 rounded-[6px] border border-[#DCE1EE] p-2.5 flex flex-col max-h-[calc(100vh-200px)]"
                >
                  {/* Tinted Column Header */}
                  <div className={`p-2.5 rounded-[5px] border mb-2.5 ${tintClass}`}>
                    <div className="font-bold text-xs flex items-center justify-between">
                      <span>
                        {stage.name} ({stageDeals.length})
                      </span>
                      {(stage.isWon || stage.isLost) && currentUser.role !== 'admin' && (
                        <span title="Closed stage — only Admin can reopen">
                          <Lock className="w-3 h-3 opacity-70" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold mt-0.5">{formatBDT(stageTotal)}</div>
                  </div>

                  {/* Deal Cards */}
                  <div className="space-y-2.5 overflow-y-auto flex-1 pr-0.5">
                    {stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, deal.id)}
                        onClick={() => navigate(`/deals/${deal.id}`)}
                        className="bg-white border border-[#DCE1EE] hover:border-[#6558DC] rounded-[5px] p-3 shadow-2xs cursor-pointer active:cursor-grabbing transition-all space-y-1.5"
                      >
                        <h4 className="text-xs font-bold text-[#18213D] leading-snug">
                          {deal.title}
                        </h4>
                        <div className="text-[11px] text-[#667085] truncate">
                          {deal.companyName}
                        </div>
                        <div className="text-xs font-bold text-[#18213D] pt-1">
                          {formatBDT(deal.value)}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#667085] pt-1 border-t border-[#F0F2FA]">
                          <span>{deal.ownerName.split(' ')[0]}</span>
                          <span>{formatDate(deal.expectedClose)}</span>
                        </div>
                        {deal.lossReason && (
                          <div className="text-[10px] text-[#DB5867] bg-[#FFF5F5] px-1.5 py-0.5 rounded font-semibold">
                            Lost: {deal.lossReason}
                          </div>
                        )}
                      </div>
                    ))}

                    {stageDeals.length === 0 && (
                      <div className="h-24 border border-dashed border-[#DCE1EE] rounded-[5px] flex items-center justify-center text-[11px] text-[#667085]">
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
                  <th className="py-3 px-4 font-semibold">Deal Title</th>
                  <th className="py-3 px-3 font-semibold">Company</th>
                  <th className="py-3 px-3 font-semibold">Contact</th>
                  <th className="py-3 px-3 font-semibold">Stage</th>
                  <th className="py-3 px-3 font-semibold text-right">Value (BDT)</th>
                  <th className="py-3 px-3 font-semibold">Owner</th>
                  <th className="py-3 px-3 font-semibold">Expected Close</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {filteredDeals.map((d) => {
                  const st = activePipeline.stages.find((s) => s.id === d.stageId);
                  return (
                    <tr
                      key={d.id}
                      onClick={() => navigate(`/deals/${d.id}`)}
                      className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-[#18213D]">{d.title}</td>
                      <td className="py-3 px-3 text-[#667085]">{d.companyName}</td>
                      <td className="py-3 px-3 text-[#18213D]">{d.contactName}</td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            st?.isWon ? 'success' : st?.isLost ? 'danger' : 'primary'
                          }
                        >
                          {st?.name || d.stageId}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[#18213D]">
                        {formatBDT(d.value)}
                      </td>
                      <td className="py-3 px-3 text-[#18213D] font-medium">{d.ownerName}</td>
                      <td className="py-3 px-3 text-[#667085]">
                        {formatDate(d.expectedClose)}
                      </td>
                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => deleteDeal(d.id)}
                          className="p-1 text-[#667085] hover:text-[#DB5867] rounded cursor-pointer"
                          title="Soft Delete Deal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* I07: MARK WON MODAL */}
      <Modal
        isOpen={isWonModalOpen}
        onClose={() => setIsWonModalOpen(false)}
        title="Confirm Deal Won! (I07)"
        description="Closes deal as Won, appends stage history, and updates monthly quota achievement."
      >
        <div className="space-y-4">
          <p className="text-xs text-[#18213D]">
            Are you sure you want to mark <strong>{dealToClose?.title}</strong> as{' '}
            <strong className="text-[#28A76A]">WON</strong> for{' '}
            <strong>{formatBDT(dealToClose?.value || 0)}</strong>?
          </p>
          {currentUser.role !== 'admin' && (
            <p className="text-[11px] text-[#667085] bg-[#F6F7FC] p-2.5 rounded border border-[#DCE1EE]">
              Note: Once closed as Won, only an Administrator can reopen this deal.
            </p>
          )}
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

      {/* I08: MARK LOST MODAL */}
      <Modal
        isOpen={isLostModalOpen}
        onClose={() => setIsLostModalOpen(false)}
        title="Mark Deal as Lost (I08)"
        description="A mandatory loss reason is required for lost deal analysis."
      >
        <div className="space-y-4">
          <Select
            label="Mandatory Loss Reason *"
            value={lossReason}
            onChange={(e) => setLossReason(e.target.value as LossOrUnqualifyReason)}
          >
            <option value="Price">Price</option>
            <option value="Competitor">Competitor</option>
            <option value="No Budget">No Budget</option>
            <option value="No Response">No Response</option>
            <option value="Other">Other</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsLostModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmLost}>
              Confirm Deal Lost
            </Button>
          </div>
        </div>
      </Modal>

      {/* D21: ADD DEAL MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Deal (D21)"
        description="Create a new opportunity with BDT contract value and custom fields."
      >
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <TextInput
            label="Deal Title *"
            value={newDealTitle}
            onChange={(e) => setNewDealTitle(e.target.value)}
            placeholder="e.g. Apex ERP Implementation"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Company Name *"
              value={newDealCompany}
              onChange={(e) => setNewDealCompany(e.target.value)}
              required
            />
            <TextInput
              label="Primary Contact *"
              value={newDealContact}
              onChange={(e) => setNewDealContact(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Deal Amount (BDT ৳) *"
              type="number"
              value={newDealValue}
              onChange={(e) => setNewDealValue(Number(e.target.value))}
              required
            />
            <TextInput
              label="Expected Close Date *"
              type="date"
              value={newDealCloseDate}
              onChange={(e) => setNewDealCloseDate(e.target.value)}
              required
            />
          </div>

          <Select
            label="Initial Pipeline Stage"
            value={newDealStage}
            onChange={(e) => setNewDealStage(e.target.value)}
          >
            {activePipeline.stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>

          <CustomFieldsFormSection
            entityType="deal"
            fields={customFields}
            values={newDealCustomFields}
            onChange={(name, val) =>
              setNewDealCustomFields((p) => ({ ...p, [name]: val }))
            }
          />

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

// --- D20: DEDICATED DEAL DETAIL VIEW (Matching Desktop & Mobile Deal Detail Mockup) ---
export const DealDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    visibleDeals,
    rawDeals,
    pipelines,
    customFields,
    visibleActivities,
    visibleTasks,
    attachments,
    moveDealStage,
    markDealWon,
    markDealLost,
    updateDeal,
    deleteDeal,
    logActivity,
    uploadAttachment,
    deleteAttachment,
    toggleTaskComplete,
    currentUser,
  } = useCRM();

  const deal = visibleDeals.find((d) => d.id === id);
  const existsInRaw = rawDeals.some((d) => d.id === id);

  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'tasks' | 'files'>(
    'overview'
  );
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [lossReason, setLossReason] = useState<LossOrUnqualifyReason>('Price');
  const [isLogActOpen, setIsLogActOpen] = useState(false);
  const [actDesc, setActDesc] = useState('');
  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(deal?.title || '');
  const [editValue, setEditValue] = useState(deal?.value || 0);

  if (!deal && existsInRaw) {
    return <PermissionDenied onBack={() => navigate('/deals')} />;
  }

  if (!deal) {
    return (
      <Card className="max-w-md mx-auto my-12 text-center py-8 space-y-3">
        <div className="text-sm font-bold">Deal Not Found</div>
        <Button size="sm" onClick={() => navigate('/deals')}>
          Back to Pipeline
        </Button>
      </Card>
    );
  }

  const pipeline = pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
  const currentStage = pipeline.stages.find((s) => s.id === deal.stageId);
  const isClosed = currentStage?.isWon || currentStage?.isLost;
  const dealActivities = visibleActivities.filter((a) => a.relatedRecord?.id === deal.id);
  const dealTasks = visibleTasks.filter((t) => t.relatedRecord?.id === deal.id);

  const handleStageClick = (stageId: string) => {
    const target = pipeline.stages.find((s) => s.id === stageId);
    if (isClosed && currentUser.role !== 'admin') {
      moveDealStage(deal.id, stageId); // triggers permission denied toast
      return;
    }
    if (target?.isWon) {
      markDealWon(deal.id);
    } else if (target?.isLost) {
      setIsLostModalOpen(true);
    } else {
      moveDealStage(deal.id, stageId);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button onClick={() => navigate('/deals')} className="hover:text-[#6558DC] cursor-pointer">
          ← Deal Pipeline
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">Deal Details (D20)</span>
      </div>

      {/* DEAL HEADER CARD (Matches Mobile & Desktop Deal Detail) */}
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#18213D]">{deal.title}</h1>
            <p className="text-xs text-[#667085] mt-0.5">{deal.companyName}</p>
            <div className="flex items-center gap-3 mt-2.5">
              <span className="text-2xl font-bold text-[#18213D]">{formatBDT(deal.value)}</span>
              <Badge
                variant={
                  currentStage?.isWon
                    ? 'success'
                    : currentStage?.isLost
                    ? 'danger'
                    : 'primary'
                }
              >
                {currentStage?.name || deal.stageId}
              </Badge>
              {deal.lossReason && (
                <Badge variant="danger">Lost Reason: {deal.lossReason}</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsLogActOpen(true)}
            >
              Log Activity
            </Button>
            {(!isClosed || currentUser.role === 'admin') && (
              <>
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => markDealWon(deal.id)}
                >
                  Mark Won (I07)
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setIsLostModalOpen(true)}
                >
                  Mark Lost (I08)
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              icon={<Edit className="w-3.5 h-3.5" />}
              onClick={() => {
                setEditTitle(deal.title);
                setEditValue(deal.value);
                setIsEditOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-[#DB5867]"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => {
                deleteDeal(deal.id);
                navigate('/deals');
              }}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Interactive Stage Progression Bar */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-[11px] text-[#667085] mb-1.5">
            <span>Pipeline Stage Progression ({pipeline.name})</span>
            {isClosed && currentUser.role !== 'admin' && (
              <span className="text-[#DB5867] font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Closed stage locked (Admin required to reopen)
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {pipeline.stages.map((s) => {
              const isCurrent = s.id === deal.stageId;
              return (
                <button
                  key={s.id}
                  onClick={() => handleStageClick(s.id)}
                  className={`py-2 px-2 rounded-[5px] text-xs font-semibold transition-all cursor-pointer truncate ${
                    isCurrent
                      ? 'bg-[#6558DC] text-white shadow-xs'
                      : 'bg-[#F0F2FA] text-[#667085] hover:bg-[#E4E8F4] hover:text-[#18213D]'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tabs (Matching Mobile Deal Detail: Overview | Activity | Tasks | Files) */}
        <div className="flex items-center gap-6 pt-3 border-t border-[#DCE1EE] text-xs font-semibold">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'activity', label: `Activity & History (${dealActivities.length})` },
            { id: 'tasks', label: `Tasks (${dealTasks.length})` },
            { id: 'files', label: 'Files (10MB)' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'border-[#6558DC] text-[#6558DC]'
                  : 'border-transparent text-[#667085] hover:text-[#18213D]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {/* TAB CONTENT */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Deal Information Card (Matches Mobile Deal Detail Screenshot) */}
          <Card className="space-y-3 text-xs">
            <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
              Deal Information
            </h2>
            <div className="flex justify-between py-1">
              <span className="text-[#667085]">Pipeline</span>
              <span className="font-semibold text-[#18213D]">{pipeline.name}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#667085]">Company</span>
              <span className="font-semibold text-[#6558DC]">{deal.companyName}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#667085]">Contact</span>
              <span className="font-semibold text-[#18213D]">{deal.contactName}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#667085]">Owner</span>
              <span className="font-semibold text-[#18213D]">{deal.ownerName}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#667085]">Expected Close</span>
              <span className="font-semibold text-[#18213D]">
                {formatDate(deal.expectedClose)}
              </span>
            </div>
            {customFields
              .filter((cf) => cf.entityType === 'deal')
              .map((cf) => (
                <div key={cf.id} className="flex justify-between py-1 border-t border-[#F0F2FA]">
                  <span className="text-[#667085]">{cf.label}</span>
                  <span className="font-semibold text-[#18213D]">
                    {deal.customFields?.[cf.name] || '12'}
                  </span>
                </div>
              ))}
          </Card>

          {/* Stage Transition History */}
          <Card className="space-y-3 text-xs">
            <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
              Stage Progression History
            </h2>
            <div className="space-y-2.5">
              {(deal.stageHistory || []).map((sh, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded bg-[#F6F7FC] border border-[#DCE1EE] flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-[#18213D]">{sh.stageName}</span>
                    <span className="text-[#667085] ml-2">by {sh.changedBy}</span>
                  </div>
                  <span className="text-[11px] text-[#667085]">
                    {formatDateTime(sh.changedAt)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'activity' && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">Deal Activity Timeline</h2>
            <Button size="sm" onClick={() => setIsLogActOpen(true)}>
              + Log Activity
            </Button>
          </div>
          {dealActivities.map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE] text-xs"
            >
              <div className="font-bold text-[#18213D]">{act.title}</div>
              <p className="text-[#667085] mt-0.5">{act.description}</p>
              <div className="text-[10px] text-[#667085] mt-1">
                {act.actorName} · {act.timestamp}
              </div>
            </div>
          ))}
        </Card>
      )}

      {activeTab === 'tasks' && (
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Associated Tasks ({dealTasks.length})
          </h2>
          {dealTasks.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded border border-[#DCE1EE] flex items-center justify-between text-xs"
            >
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => toggleTaskComplete(t.id)}
                  className="rounded text-[#6558DC]"
                />
                <span className="font-semibold text-[#18213D]">{t.title}</span>
              </label>
              <span className="text-[#667085]">{t.dueTime}</span>
            </div>
          ))}
        </Card>
      )}

      {activeTab === 'files' && (
        <Card>
          <AttachmentManager
            entityType="deal"
            entityId={deal.id}
            attachments={attachments}
            onUpload={uploadAttachment}
            onDelete={deleteAttachment}
          />
        </Card>
      )}

      {/* I08: MARK LOST MODAL */}
      <Modal
        isOpen={isLostModalOpen}
        onClose={() => setIsLostModalOpen(false)}
        title="Mark Deal as Lost (I08)"
      >
        <div className="space-y-4">
          <Select
            label="Mandatory Loss Reason *"
            value={lossReason}
            onChange={(e) => setLossReason(e.target.value as LossOrUnqualifyReason)}
          >
            <option value="Price">Price</option>
            <option value="Competitor">Competitor</option>
            <option value="No Budget">No Budget</option>
            <option value="No Response">No Response</option>
            <option value="Other">Other</option>
          </Select>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsLostModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                markDealLost(deal.id, lossReason);
                setIsLostModalOpen(false);
              }}
            >
              Confirm Lost
            </Button>
          </div>
        </div>
      </Modal>

      {/* I02: LOG ACTIVITY MODAL */}
      <Modal
        isOpen={isLogActOpen}
        onClose={() => setIsLogActOpen(false)}
        title="Log Deal Activity (I02)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            logActivity({
              type: actType,
              title: `${actType.toUpperCase()} — ${deal.title}`,
              description: actDesc,
              actorId: currentUser.id,
              actorName: currentUser.name,
              relatedRecord: { type: 'deal', id: deal.id, title: deal.title },
            });
            setActDesc('');
            setIsLogActOpen(false);
          }}
          className="space-y-4"
        >
          <Select
            label="Activity Type"
            value={actType}
            onChange={(e) => setActType(e.target.value as any)}
          >
            <option value="call">Phone Call</option>
            <option value="meeting">Client Meeting</option>
            <option value="email">Email Sent</option>
            <option value="note">Internal Note</option>
          </Select>
          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Summary & Notes *
            </label>
            <textarea
              value={actDesc}
              onChange={(e) => setActDesc(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-[#DCE1EE] rounded-[5px]"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsLogActOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Activity</Button>
          </div>
        </form>
      </Modal>

      {/* D21: EDIT DEAL MODAL */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Deal (D21)">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateDeal(deal.id, { title: editTitle, value: Number(editValue) });
            setIsEditOpen(false);
          }}
          className="space-y-4"
        >
          <TextInput
            label="Deal Title *"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
          />
          <TextInput
            label="Deal Value (BDT ৳) *"
            type="number"
            value={editValue}
            onChange={(e) => setEditValue(Number(e.target.value))}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
