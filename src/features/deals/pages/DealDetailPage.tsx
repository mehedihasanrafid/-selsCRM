import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trash2, Edit } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  AttachmentManager,
  SalesTemplatePicker,
  PermissionDenied,
} from '../../../shared/ui';
import {
  formatBDT,
  formatDate,
  formatDateTime,
} from '../../../shared/utils/formatters';
import { LossOrUnqualifyReason } from '../../../types';
import { DealQuotationBuilder, QuoteLineItem } from '../components/DealQuotationBuilder';

export const DealDetailPage: React.FC = () => {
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
  const isRestrictedDeal = !deal && Boolean(id && rawDeals.some((d) => d.id === id));

  const [activeTab, setActiveTab] = useState<
    'overview' | 'quotation' | 'activity' | 'tasks' | 'files'
  >('overview');
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [lossReason, setLossReason] = useState<LossOrUnqualifyReason>('Price');
  const [isLogActOpen, setIsLogActOpen] = useState(false);
  const [actDesc, setActDesc] = useState('');
  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(deal?.title || '');
  const [editValue, setEditValue] = useState(deal?.value || 0);

  // Interactive Quotation / Proposal Builder State (CPQ)
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([
    {
      id: 'qi-1',
      description: `${deal?.title || 'Enterprise Software'} — Core Platform License (50 Users)`,
      qty: 1,
      unitPrice: Math.round((deal?.value || 1200000) * 0.65),
    },
    {
      id: 'qi-2',
      description: 'Implementation, Data Migration & On-Site Training (Dhaka/Gazipur)',
      qty: 1,
      unitPrice: Math.round((deal?.value || 1200000) * 0.2),
    },
    {
      id: 'qi-3',
      description: 'Annual 24/7 Priority SLA & Maintenance (Year 1)',
      qty: 1,
      unitPrice: Math.round((deal?.value || 1200000) * 0.15),
    },
  ]);
  const [discountPct, setDiscountPct] = useState(5);
  const [vatPct, setVatPct] = useState(7.5);
  const [isQuotePreviewOpen, setIsQuotePreviewOpen] = useState(false);

  if (isRestrictedDeal) {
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

  const quoteSubtotal = quoteItems.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0
  );
  const quoteDiscountAmt = Math.round((quoteSubtotal * discountPct) / 100);
  const quoteTaxable = quoteSubtotal - quoteDiscountAmt;
  const quoteVatAmt = Math.round((quoteTaxable * vatPct) / 100);
  const quoteGrandTotal = quoteTaxable + quoteVatAmt;

  const handleSyncQuoteToDeal = () => {
    updateDeal(deal.id, { value: quoteGrandTotal });
    uploadAttachment({
      fileName: `Commercial_Quotation_${deal.companyName.replace(/\s+/g, '_')}_${new Date()
        .toISOString()
        .slice(0, 10)}.pdf`,
      fileSize: 1420000,
      fileType: 'application/pdf',
      entityType: 'deal',
      entityId: deal.id,
    });
    logActivity({
      type: 'note',
      title: `Generated Commercial Quotation (${formatBDT(quoteGrandTotal)})`,
      description: `Line items: ${quoteItems.length} · Discount: ${discountPct}% · VAT: ${vatPct}%. PDF attached to deal.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'deal', id: deal.id, title: deal.title },
    });
  };

  const pipeline =
    pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
  const currentStage = pipeline.stages.find((s) => s.id === deal.stageId);
  const dealActivities = visibleActivities.filter(
    (a) => a.relatedRecord?.id === deal.id
  );
  const dealTasks = visibleTasks.filter((t) => t.relatedRecord?.id === deal.id);

  const handleStageClick = (stageId: string) => {
    const target = pipeline.stages.find((s) => s.id === stageId);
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
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button
          onClick={() => navigate('/deals')}
          className="hover:text-[#6558DC] cursor-pointer"
        >
          ← Deal Pipeline
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">Deal Details ({deal.title})</span>
      </div>

      {/* DEAL HEADER CARD */}
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#18213D]">{deal.title}</h1>
            <p className="text-xs text-[#667085] mt-0.5">{deal.companyName}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2.5">
              <span className="text-2xl font-bold text-[#18213D]">
                {formatBDT(deal.value)}
              </span>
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
              <Badge variant="info" size="sm">
                Win Probability: {deal.probability ?? currentStage?.probability ?? 50}%
              </Badge>
              {deal.lossReason && (
                <Badge variant="danger">Lost Reason: {deal.lossReason}</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setActiveTab('quotation')}
            >
              ⚡ Quotation Builder
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsLogActOpen(true)}
            >
              Log Activity
            </Button>
            <Button
              size="sm"
              variant="success"
              onClick={() => markDealWon(deal.id)}
            >
              Mark Won
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setIsLostModalOpen(true)}
            >
              Mark Lost
            </Button>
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
          <div className="text-[11px] text-[#667085] mb-1.5">
            Pipeline Stage Progression ({pipeline.name}) — Click any stage to transition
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

        {/* Tabs */}
        <div className="flex items-center gap-6 pt-3 border-t border-[#DCE1EE] text-xs font-semibold overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview' },
            {
              id: 'quotation',
              label: `Quotation / Proposal Builder (${formatBDT(quoteGrandTotal)})`,
            },
            { id: 'activity', label: `Activity & History (${dealActivities.length})` },
            { id: 'tasks', label: `Tasks (${dealTasks.length})` },
            { id: 'files', label: 'Files (10MB)' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer shrink-0 ${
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

      {/* QUOTATION / PROPOSAL BUILDER TAB (CPQ) */}
      {activeTab === 'quotation' && (
        <DealQuotationBuilder
          deal={deal}
          quoteItems={quoteItems}
          setQuoteItems={setQuoteItems}
          discountPct={discountPct}
          setDiscountPct={setDiscountPct}
          vatPct={vatPct}
          setVatPct={setVatPct}
          quoteSubtotal={quoteSubtotal}
          quoteDiscountAmt={quoteDiscountAmt}
          quoteVatAmt={quoteVatAmt}
          quoteGrandTotal={quoteGrandTotal}
          isQuotePreviewOpen={isQuotePreviewOpen}
          setIsQuotePreviewOpen={setIsQuotePreviewOpen}
          onSyncQuoteToDeal={handleSyncQuoteToDeal}
        />
      )}

      {/* TAB CONTENT */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                <div
                  key={cf.id}
                  className="flex justify-between py-1 border-t border-[#F0F2FA]"
                >
                  <span className="text-[#667085]">{cf.label}</span>
                  <span className="font-semibold text-[#18213D]">
                    {deal.customFields?.[cf.name] || '12'}
                  </span>
                </div>
              ))}
          </Card>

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
                {act.actorName} · {formatDateTime(act.timestamp)}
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

      <Modal
        isOpen={isLostModalOpen}
        onClose={() => setIsLostModalOpen(false)}
        title="Mark Deal as Lost"
      >
        <div className="space-y-4">
          <Select
            label="Loss Reason *"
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

      <Modal
        isOpen={isLogActOpen}
        onClose={() => setIsLogActOpen(false)}
        title="Log Deal Activity & Smart Templates"
        maxWidth="lg"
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
          <SalesTemplatePicker
            contactName={deal.contactName}
            companyName={deal.companyName}
            dealValueFormatted={formatBDT(deal.value)}
            senderName={currentUser.name}
            onApply={(type, _subj, body) => {
              setActType(type);
              setActDesc(body);
            }}
          />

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
              rows={4}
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

      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Deal">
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
