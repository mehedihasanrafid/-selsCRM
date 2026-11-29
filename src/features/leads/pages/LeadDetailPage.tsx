import { useEffect as useRecordEffect } from 'react';
import { formatDateTime } from '../../../shared/utils/formatters';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Phone,
  Check,
  Edit,
  Trash2,
  RefreshCw,
  FileText,
  GitCommit,
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import {
  CustomFieldsFormSection,
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  LeadStatusBadge,
  AttachmentManager,
  SalesTemplatePicker,
  DuplicateMatchAlert,
  PermissionDenied,
} from '../../../shared/ui';
import {
  formatDate,
  formatBDT,
  normalizeBDPhone,
} from '../../../shared/utils/formatters';
import { LossOrUnqualifyReason, DuplicateMatch } from '../../../types';
import type { LeadFieldErrors } from '../model/leadValidation';
import { TaskFormModal } from '../../tasks/components/TaskFormModal';
import { formatTaskDue } from '../../../shared/utils/dates';

export const LeadDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { ensureRecord } = useCRM();
  useRecordEffect(() => { if (id) void ensureRecord?.('leads', id); }, [id, ensureRecord]);
  const navigate = useNavigate();
  const {
    now,
    visibleLeads,
    rawLeads,
    users,
    pipelines,
    customFields,
    visibleActivities,
    visibleTasks,
    attachments,
    qualifyLead,
    unqualifyLead,
    reassignLead,
    convertLead,
    updateLead,
    deleteLead,
    logActivity,
    addTask,
    toggleTaskComplete,
    uploadAttachment,
    deleteAttachment,
    currentUser,
  } = useCRM();

  const lead = visibleLeads.find((l) => l.id === id);
  const isRestrictedLead = !lead && Boolean(id && rawLeads.some((l) => l.id === id));

  const [activeTab, setActiveTab] = useState<
    'overview' | 'timeline' | 'tasks' | 'files' | 'notes'
  >('timeline');

  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isUnqualifyOpen, setIsUnqualifyOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLogActOpen, setIsLogActOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  const [convertOpts, setConvertOpts] = useState({
    companyCustomFields: {} as Record<string,unknown>, contactCustomFields: {} as Record<string,unknown>, dealCustomFields: {} as Record<string,unknown>,
    createContact: true,
    createCompany: true,
    createDeal: true,
    dealTitle: lead ? `${lead.company} ERP Implementation` : '',
    dealValue: lead?.estimatedBudget || 1200000,
    pipelineId: pipelines[0]?.id || 'pipe-1',
  });

  const [newOwnerId, setNewOwnerId] = useState(lead?.ownerId || users[0]?.id || '');
  const [unqualifyReason, setUnqualifyReason] = useState<LossOrUnqualifyReason>('No Budget');

  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [callOutcome, setCallOutcome] = useState('Interested and asked for a proposal');
  const [actDesc, setActDesc] = useState('');


  const [editName, setEditName] = useState(lead?.name || '');
  const [editPhone, setEditPhone] = useState(lead?.phone || '');
  const [editEmail, setEditEmail] = useState(lead?.email || '');
  const [editCompany, setEditCompany] = useState(lead?.company || '');
  const [editNotes, setEditNotes] = useState(lead?.notes || '');
  const [newTagInput, setNewTagInput] = useState('');
  const [editErrors, setEditErrors] = useState<LeadFieldErrors>({});
  const [editDuplicate, setEditDuplicate] = useState<DuplicateMatch | null>(null);
  useEffect(() => { if (isEditOpen && lead) { setEditName(lead.name); setEditPhone(lead.phone); setEditEmail(lead.email); setEditCompany(lead.company); setEditNotes(lead.notes || ''); setEditErrors({}); setEditDuplicate(null); } }, [isEditOpen, lead?.id]);

  if (isRestrictedLead) {
    return <PermissionDenied onBack={() => navigate('/leads')} />;
  }

  if (!lead) {
    return (
      <Card className="max-w-lg mx-auto my-12 text-center py-8 space-y-3">
        <div className="text-sm font-bold text-[#18213D]">Lead Not Found</div>
        <Button size="sm" variant="outline" onClick={() => navigate('/leads')}>
          Back to Leads
        </Button>
      </Card>
    );
  }

  const leadActivities = visibleActivities.filter(
    (a) => a.relatedRecord?.id === lead.id || a.relatedRecord?.title === lead.name
  );
  const leadTasks = visibleTasks.filter((t) => t.relatedRecord?.id === lead.id);

  const handleConvertSubmit = async () => {
    const res = await convertLead(lead.id, {
      ...convertOpts,
      dealTitle: convertOpts.dealTitle || `${lead.company} Deal`,
    });
    if (!res) return;
    setIsConvertOpen(false);
    if (res.dealId) {
      navigate(`/deals/${res.dealId}`);
    }
  };

  const handleLogActivitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await logActivity({
      type: actType,
      title:
        actType === 'call'
          ? `Call — ${callOutcome}`
          : `${actType.toUpperCase()} — ${lead.company}`,
      description: actDesc || 'Followed up with client regarding requirements.',
      actorId: currentUser.id,
      actorName: currentUser.name,
      callOutcome: actType === 'call' ? callOutcome : undefined,
      relatedRecord: { type: 'lead', id: lead.id, title: lead.name },
    })) === false) return;
    setActDesc('');
    setIsLogActOpen(false);
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    if (!(await updateLead(lead.id, {
      tags: Array.from(new Set([...(lead.tags || []), newTagInput.trim()])),
    })).success) return;
    setNewTagInput('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button
          onClick={() => navigate('/leads')}
          className="hover:text-[#6558DC] font-medium cursor-pointer"
        >
          ← Leads
        </button>
        <span>›</span>
        <span className="text-[#18213D] font-semibold">Lead Details ({lead.name})</span>
      </div>

      {/* LEAD DETAIL HEADER CARD */}
      <Card className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#6558DC]/15 text-[#6558DC] font-bold text-lg flex items-center justify-center shrink-0">
              {lead.name
                .split(' ')
                .map((n) => n[0])
                .join('')}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#18213D]">{lead.name}</h1>
              <p className="text-xs text-[#667085] mt-0.5">
                {lead.designation ? `${lead.designation} · ` : ''}
                {lead.company}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <LeadStatusBadge status={lead.status} />
                {lead.leadScore && (
                  <Badge variant="primary" size="sm">
                    Lead Score: {lead.leadScore}/100
                  </Badge>
                )}
                {lead.estimatedBudget && (
                  <Badge variant="info" size="sm">
                    Est. Budget: {formatBDT(lead.estimatedBudget)}
                  </Badge>
                )}
                <span className="text-xs text-[#667085]">· Owner: {lead.ownerName}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              icon={<Check className="w-3.5 h-3.5" />}
              onClick={() => {
                setConvertOpts((prev) => ({
                  ...prev,
                  dealTitle: `${lead.company} ERP Implementation`,
                  dealValue: lead.estimatedBudget || 1200000,
                }));
                setIsConvertOpen(true);
              }}
            >
              Convert
            </Button>

            {lead.status !== 'Qualified' && (
              <Button size="sm" variant="success" onClick={async () => await qualifyLead(lead.id)}>
                Qualify
              </Button>
            )}

            {lead.status !== 'Unqualified' && (
              <Button size="sm" variant="outline" onClick={() => setIsUnqualifyOpen(true)}>
                Unqualify
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => setIsReassignOpen(true)}
            >
              Reassign
            </Button>

            <Button
              size="sm"
              variant="outline"
              icon={<Edit className="w-3.5 h-3.5" />}
              onClick={() => {
                setEditName(lead.name);
                setEditCompany(lead.company);
                setEditPhone(lead.phone);
                setEditEmail(lead.email);
                setEditNotes(lead.notes || '');
                setIsEditOpen(true);
              }}
            >
              Edit
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className="text-[#DB5867] hover:bg-[#FFF5F5]"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={async () => {
                if ((await deleteLead(lead.id)) === false) return;
                navigate('/leads');
              }}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* 5 Tabs Bar */}
        <div className="flex items-center gap-6 mt-6 pt-3 border-t border-[#DCE1EE] text-xs font-semibold overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'timeline', label: 'Activities & Timeline' },
            { id: 'tasks', label: `Tasks (${leadTasks.length})` },
            { id: 'files', label: 'Files' },
            { id: 'notes', label: 'Notes' },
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

      {/* 3-COLUMN BODY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN */}
        <Card className="lg:col-span-3 space-y-4 h-fit">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Lead Information
          </h2>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#667085]">Phone</span>
              <span className="font-mono font-semibold text-[#18213D]">{lead.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Email</span>
              <span className="font-medium text-[#6558DC] truncate max-w-[160px]">
                {lead.email}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Company</span>
              <span className="font-semibold text-[#18213D]">{lead.company}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Source</span>
              <span className="font-medium text-[#18213D]">{lead.source}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Owner</span>
              <span className="font-semibold text-[#18213D]">{lead.ownerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Created</span>
              <span className="text-[#18213D]">{formatDate(lead.created)}</span>
            </div>

            {customFields
              .filter((cf) => cf.entityType === 'lead')
              .map((cf) => (
                <div
                  key={cf.id}
                  className="flex justify-between pt-1 border-t border-[#F0F2FA]"
                >
                  <span className="text-[#667085]">{cf.label}</span>
                  <span className="font-semibold text-[#18213D]">
                    {String(lead.customFields?.[cf.name] ?? '—')}
                  </span>
                </div>
              ))}
          </div>

          <div className="pt-3 border-t border-[#DCE1EE]">
            <h3 className="text-xs font-bold text-[#18213D] mb-2">Tags</h3>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {(lead.tags || ['VIP', 'ERP']).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
            <form onSubmit={handleAddTag} className="flex gap-1.5">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                placeholder="+ Add tag..."
                className="flex-1 px-2 py-1 text-xs border border-[#DCE1EE] rounded"
              />
              <Button size="sm" type="submit" variant="secondary">
                Add
              </Button>
            </form>
          </div>
        </Card>

        {/* CENTER COLUMN */}
        <Card className="lg:col-span-6 space-y-4">
          {activeTab === 'files' ? (
            <AttachmentManager
              entityType="lead"
              entityId={lead.id}
              attachments={attachments}
              onUpload={uploadAttachment}
              onDelete={deleteAttachment}
            />
          ) : activeTab === 'notes' ? (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-[#18213D]">Lead Qualification Notes</h2>
              <textarea
                value={editNotes || lead.notes || ''}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={5}
                className="w-full p-3 text-xs border border-[#DCE1EE] rounded-[5px]"
                placeholder="Write internal qualification notes..."
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={async () => await updateLead(lead.id, { notes: editNotes })}
                >
                  Save Note
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE1EE]">
                <h2 className="text-sm font-bold text-[#18213D]">Activity Timeline</h2>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => setIsLogActOpen(true)}
                >
                  Log Activity (Call / Note)
                </Button>
              </div>

              <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#DCE1EE]">
                {leadActivities.map((act) => (
                  <div key={act.id} className="relative pl-9 text-xs">
                    <div
                      className={`w-7 h-7 rounded-full absolute left-0 top-0 flex items-center justify-center border-2 border-white shadow-2xs ${
                        act.type === 'stage_change'
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : act.type === 'call'
                          ? 'bg-[#DBEAFE] text-[#2563EB]'
                          : act.type === 'note'
                          ? 'bg-[#FEF3C7] text-[#D97706]'
                          : 'bg-[#EDE9FE] text-[#6558DC]'
                      }`}
                    >
                      {act.type === 'call' ? (
                        <Phone className="w-3.5 h-3.5" />
                      ) : act.type === 'note' ? (
                        <FileText className="w-3.5 h-3.5" />
                      ) : (
                        <GitCommit className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="p-3 rounded-[6px] bg-[#F6F7FC] border border-[#DCE1EE]">
                      <div className="font-bold text-[#18213D]">{act.title}</div>
                      <p className="text-[#667085] mt-0.5">{act.description}</p>
                      <div className="text-[10px] text-[#667085] mt-1.5">
                        by {act.actorName} · {formatDateTime(act.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* RIGHT COLUMN */}
        <Card className="lg:col-span-3 space-y-3 h-fit">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Next Actions
          </h2>

          <div className="space-y-2.5">
            {leadTasks.length === 0 ? (
              <div className="p-3 rounded-[5px] border border-[#DCE1EE] text-xs text-[#667085]">
                No pending tasks scheduled.
              </div>
            ) : (
              leadTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-[5px] border border-[#DCE1EE] flex items-start gap-2.5 text-xs hover:bg-[#F6F7FC]"
                >
                  <input
                    type="checkbox"
                    checked={t.status === 'completed'}
                    onChange={async () => await toggleTaskComplete(t.id)}
                    className="mt-0.5 rounded text-[#6558DC] cursor-pointer"
                  />
                  <div>
                    <div
                      className={`font-bold ${
                        t.status === 'completed'
                          ? 'line-through text-[#667085]'
                          : 'text-[#18213D]'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        t.status === 'overdue'
                          ? 'text-[#DB5867] font-semibold'
                          : 'text-[#667085]'
                      }`}
                    >
                      Due: {formatTaskDue(t, now)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <Button
            size="sm"
            variant="outline"
            className="w-full"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddTaskOpen(true)}
          >
            Add Task
          </Button>
        </Card>
      </div>

      {/* MODALS */}
      <Modal
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="Convert Lead into Opportunity"
        description="Creates Contact, Company, and optional Deal while preserving lead history."
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px]">
            Converting <strong>{lead.name}</strong> ({lead.company})
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 font-semibold text-[#18213D] cursor-pointer">
              <input
                type="checkbox"
                checked={convertOpts.createContact}
                onChange={(e) =>
                  setConvertOpts((p) => ({ ...p, createContact: e.target.checked }))
                }
                className="rounded text-[#6558DC]"
              />
              <span>Create Contact: {lead.name}</span>
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#18213D] cursor-pointer">
              <input
                type="checkbox"
                checked={convertOpts.createCompany}
                onChange={(e) =>
                  setConvertOpts((p) => ({ ...p, createCompany: e.target.checked }))
                }
                className="rounded text-[#6558DC]"
              />
              <span>Create/Link Company: {lead.company}</span>
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#18213D] cursor-pointer">
              <input
                type="checkbox"
                checked={convertOpts.createDeal}
                onChange={(e) =>
                  setConvertOpts((p) => ({ ...p, createDeal: e.target.checked }))
                }
                className="rounded text-[#6558DC]"
              />
              <span>Create Deal in Pipeline</span>
            </label>
          </div>

          {convertOpts.createDeal && (
            <div className="space-y-3 pt-3 border-t border-[#DCE1EE]">
              <TextInput
                label="Deal Title *"
                value={convertOpts.dealTitle}
                onChange={(e) =>
                  setConvertOpts((p) => ({ ...p, dealTitle: e.target.value }))
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <TextInput
                  label="Deal Value (BDT ৳) *"
                  type="number"
                  value={convertOpts.dealValue}
                  onChange={(e) =>
                    setConvertOpts((p) => ({
                      ...p,
                      dealValue: Number(e.target.value),
                    }))
                  }
                />
                <Select
                  label="Target Pipeline"
                  value={convertOpts.pipelineId}
                  onChange={(e) =>
                    setConvertOpts((p) => ({ ...p, pipelineId: e.target.value }))
                  }
                >
                  {pipelines.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}

          {(['company','contact','deal'] as const).map(entity=>convertOpts[entity==='company'?'createCompany':entity==='contact'?'createContact':'createDeal'] && <CustomFieldsFormSection key={entity} entityType={entity} fields={customFields} values={convertOpts[`${entity}CustomFields`]} onChange={(name,value)=>setConvertOpts(old=>({...old,[`${entity}CustomFields`]:{...old[`${entity}CustomFields`],[name]:value}}))} />)}
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsConvertOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConvertSubmit}>
              Convert Lead Now
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isReassignOpen}
        onClose={() => setIsReassignOpen(false)}
        title="Reassign Lead Owner"
      >
        <div className="space-y-4">
          <Select
            label="Select New Owner *"
            value={newOwnerId}
            onChange={(e) => setNewOwnerId(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.role.toUpperCase()} ({u.teamName})
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsReassignOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                if ((await reassignLead(lead.id, newOwnerId)) === false) return;
                setIsReassignOpen(false);
              }}
            >
              Confirm Reassignment
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isUnqualifyOpen}
        onClose={() => setIsUnqualifyOpen(false)}
        title="Mark Lead Unqualified"
      >
        <div className="space-y-4">
          <Select
            label="Unqualified Reason *"
            value={unqualifyReason}
            onChange={(e) => setUnqualifyReason(e.target.value as LossOrUnqualifyReason)}
          >
            <option value="No Budget">No Budget</option>
            <option value="Price">Price</option>
            <option value="Competitor">Competitor</option>
            <option value="No Response">No Response</option>
            <option value="Other">Other</option>
          </Select>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsUnqualifyOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if ((await unqualifyLead(lead.id, unqualifyReason)) === false) return;
                setIsUnqualifyOpen(false);
              }}
            >
              Confirm Unqualified
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isLogActOpen}
        onClose={() => setIsLogActOpen(false)}
        title="Log Activity & Smart Sales Templates"
        maxWidth="lg"
      >
        <form onSubmit={handleLogActivitySubmit} className="space-y-4">
          <SalesTemplatePicker
            contactName={lead.name}
            companyName={lead.company}
            dealValueFormatted={formatBDT(lead.estimatedBudget || 1200000)}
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
            <option value="meeting">Meeting</option>
            <option value="email">Email</option>
            <option value="note">Note</option>
          </Select>
          {actType === 'call' && (
            <Select
              label="Call Outcome *"
              value={callOutcome}
              onChange={(e) => setCallOutcome(e.target.value)}
            >
              <option value="Interested and asked for a proposal">
                Interested and asked for a proposal
              </option>
              <option value="Callback requested">Callback requested</option>
              <option value="No answer / Left message">No answer / Left message</option>
              <option value="Not interested">Not interested</option>
            </Select>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Activity Details *
            </label>
            <textarea
              value={actDesc}
              onChange={(e) => setActDesc(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-[#DCE1EE] rounded-[5px]"
              placeholder="Summary of conversation..."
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

      <TaskFormModal isOpen={isAddTaskOpen} onClose={() => setIsAddTaskOpen(false)} users={users} currentUser={currentUser}
        initialAssigneeId={lead.ownerId} relatedRecord={{ type: 'lead', id: lead.id, title: lead.name }} onAddTask={addTask} />

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Lead Details"
      >
        <form noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const result = await updateLead(lead.id, {
              name: editName,
              company: editCompany,
              phone: normalizeBDPhone(editPhone),
              email: editEmail,
              notes: editNotes,
            });
            if (!result.success) { setEditErrors(result.errors); setEditDuplicate(result.duplicate || null); return; }
            setIsEditOpen(false);
          }}
          className="space-y-4"
        >
          <DuplicateMatchAlert match={editDuplicate} />
          {Object.keys(editErrors).length > 0 && <p role="alert" className="text-xs text-[#DB5867]">{editErrors.form || 'Please correct the highlighted fields.'}</p>}
          <TextInput
            label="Full Name *" error={editErrors.name}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <TextInput
            label="Company *" error={editErrors.company}
            value={editCompany}
            onChange={(e) => setEditCompany(e.target.value)}
            required
          />
          <TextInput
            label="Phone *" error={editErrors.phone}
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            required
          />
          <TextInput
            label="Email" type="email" error={editErrors.email}
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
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
