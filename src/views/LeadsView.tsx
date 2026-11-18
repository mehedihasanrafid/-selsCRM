import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  FileSpreadsheet,
  Download,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Check,
  ArrowRight,
  Clock,
  Edit,
  Trash2,
  UserCheck,
  RefreshCw,
  FileText,
  Video,
  GitCommit,
  Tag,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  LeadStatusBadge,
  DuplicateMatchAlert,
  CustomFieldsFormSection,
  AttachmentManager,
  PermissionDenied,
} from '../components/common/UIComponents';
import { formatDate, exportToCSV, normalizeBDPhone } from '../utils/formatters';
import { Lead, LeadSource, LossOrUnqualifyReason } from '../types';

// --- D09: LEADS LIST VIEW ---
export const LeadsView: React.FC = () => {
  const {
    visibleLeads,
    users,
    customFields,
    addLead,
    deleteLead,
    reassignLead,
    checkDuplicate,
    currentUser,
  } = useCRM();

  const navigate = useNavigate();

  // Search and Filter states (I12)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add Lead Modal (D11)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    source: 'Website' as LeadSource,
    ownerId: currentUser.id,
    notes: '',
    customFields: {} as Record<string, any>,
  });

  const duplicateMatch = checkDuplicate(leadForm.phone, leadForm.email);

  const filteredLeads = visibleLeads.filter((l) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      l.name.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.phone.includes(q) ||
      l.email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    const matchesSource = sourceFilter === 'All' || l.source === sourceFilter;
    const matchesOwner = ownerFilter === 'All' || l.ownerId === ownerFilter;
    return matchesSearch && matchesStatus && matchesSource && matchesOwner;
  });

  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLeads.map((l) => l.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    selectedIds.forEach((id) => deleteLead(id));
    setSelectedIds([]);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `salesdesk_leads_${currentUser.role}_scope.csv`,
      filteredLeads.map((l) => ({
        ID: l.id,
        Name: l.name,
        Company: l.company,
        Phone: l.phone,
        Email: l.email,
        Source: l.source,
        Status: l.status,
        Owner: l.ownerName,
        Created: l.created,
      }))
    );
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users.find((u) => u.id === leadForm.ownerId) || currentUser;
    addLead({
      name: leadForm.name,
      company: leadForm.company,
      phone: normalizeBDPhone(leadForm.phone),
      email: leadForm.email,
      source: leadForm.source,
      status: 'New',
      ownerId: owner.id,
      ownerName: owner.name,
      notes: leadForm.notes,
      customFields: leadForm.customFields,
      tags: ['New Inquiry'],
    });

    setIsAddModalOpen(false);
    setLeadForm({
      name: '',
      company: '',
      phone: '',
      email: '',
      source: 'Website',
      ownerId: currentUser.id,
      notes: '',
      customFields: {},
    });
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Leads</h1>
            <Badge variant="primary" size="sm">
              D09 · {filteredLeads.length} Visible
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Manage and qualify your incoming leads. Click any lead to open its full timeline.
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

      {/* FILTER & SEARCH TOOLBAR (I12) */}
      <Card noPadding className="p-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone, email or company..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] px-2.5 py-1">
              <span className="text-[#667085]">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-semibold text-[#18213D] focus:outline-none cursor-pointer"
              >
                <option value="All">All</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Unqualified">Unqualified</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] px-2.5 py-1">
              <span className="text-[#667085]">Source:</span>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-transparent font-semibold text-[#18213D] focus:outline-none cursor-pointer"
              >
                <option value="All">All</option>
                <option value="Website">Website</option>
                <option value="Facebook Ads">Facebook Ads</option>
                <option value="Referral">Referral</option>
                <option value="Trade Fair">Trade Fair</option>
                <option value="Cold Call">Cold Call</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] px-2.5 py-1">
              <span className="text-[#667085]">Owner:</span>
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="bg-transparent font-semibold text-[#18213D] focus:outline-none cursor-pointer"
              >
                <option value="All">All</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            {(searchTerm ||
              statusFilter !== 'All' ||
              sourceFilter !== 'All' ||
              ownerFilter !== 'All') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('All');
                  setSourceFilter('All');
                  setOwnerFilter('All');
                }}
                className="text-xs text-[#6558DC] font-semibold hover:underline px-2 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Bulk Selection Action Bar */}
        {selectedIds.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[#DCE1EE] flex items-center justify-between bg-[#6558DC]/5 px-3 py-2 rounded-[5px] text-xs">
            <span className="font-bold text-[#6558DC]">
              {selectedIds.length} lead(s) selected
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="danger" onClick={handleBulkDelete}>
                Move Selected to Trash
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSelectedIds([])}>
                Clear Selection
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* DESKTOP TABLE (Hidden on narrow mobile viewports) */}
      <Card noPadding className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 w-8">
                  <input
                    type="checkbox"
                    checked={
                      filteredLeads.length > 0 && selectedIds.length === filteredLeads.length
                    }
                    onChange={handleToggleSelectAll}
                    className="rounded text-[#6558DC] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3 font-semibold">Name</th>
                <th className="py-3 px-3 font-semibold">Company</th>
                <th className="py-3 px-3 font-semibold">Phone</th>
                <th className="py-3 px-3 font-semibold">Source</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold">Owner</th>
                <th className="py-3 px-4 font-semibold">Created</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {filteredLeads.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => navigate(`/leads/${l.id}`)}
                  className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(l.id)}
                      onChange={() => handleToggleSelect(l.id)}
                      className="rounded text-[#6558DC] cursor-pointer"
                    />
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#18213D]">{l.name}</td>
                  <td className="py-3 px-3 text-[#667085]">{l.company}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">{l.phone}</td>
                  <td className="py-3 px-3 text-[#667085]">{l.source}</td>
                  <td className="py-3 px-3">
                    <LeadStatusBadge status={l.status} />
                  </td>
                  <td className="py-3 px-3 text-[#18213D] font-medium">
                    {l.ownerName.split(' ')[0]}
                  </td>
                  <td className="py-3 px-4 text-[#667085] text-[11px]">
                    {formatDate(l.created)}
                  </td>
                  <td
                    className="py-3 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/leads/${l.id}`)}
                      >
                        Open
                      </Button>
                      <button
                        onClick={() => deleteLead(l.id)}
                        className="p-1.5 text-[#667085] hover:text-[#DB5867] rounded hover:bg-[#FFF5F5] cursor-pointer"
                        title="Soft Delete Lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3.5 bg-white border-t border-[#DCE1EE] flex items-center justify-between text-xs text-[#667085]">
          <span>Showing 1–{filteredLeads.length} of 248 leads</span>
          <div className="flex items-center gap-1">
            <button className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button className="px-2.5 py-0.5 bg-[#6558DC] text-white rounded font-semibold">
              1
            </button>
            <button className="px-2.5 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
              2
            </button>
            <button className="px-2.5 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
              3
            </button>
            <span className="px-1">...</span>
            <button className="px-2.5 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
              50
            </button>
            <button className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </Card>

      {/* MOBILE RECORD CARDS (Matching 04-component-and-screen-overview.png Mobile Leads) */}
      <div className="md:hidden space-y-2.5">
        {filteredLeads.map((l) => (
          <Card
            key={l.id}
            onClick={() => navigate(`/leads/${l.id}`)}
            className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-[#6558DC]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#6558DC]/10 text-[#6558DC] font-bold text-xs flex items-center justify-center shrink-0">
                {l.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#18213D] truncate">{l.name}</div>
                <div className="text-[11px] text-[#667085] truncate">{l.company}</div>
                <div className="text-[11px] font-mono text-[#18213D] mt-0.5">{l.phone}</div>
              </div>
            </div>
            <div className="text-right shrink-0 space-y-1">
              <LeadStatusBadge status={l.status} />
              <div className="text-[10px] text-[#667085]">Owner: {l.ownerName.split(' ')[0]}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* D11: ADD LEAD MODAL WITH I04 DUPLICATE WARNING & CUSTOM FIELDS */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Lead (D11)"
        description="Standardizes +880 phone format and checks cross-lead/contact uniqueness."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <DuplicateMatchAlert match={duplicateMatch} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Full Name *"
              value={leadForm.name}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Tanvir Hasan"
              required
            />
            <TextInput
              label="Company Name *"
              value={leadForm.company}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, company: e.target.value }))}
              placeholder="e.g. Apex Industries Ltd."
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Phone Number (+880) *"
              value={leadForm.phone}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="01712-345678"
              required
            />
            <TextInput
              label="Email Address"
              type="email"
              value={leadForm.email}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="tanvir@apex.com"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Lead Source *"
              value={leadForm.source}
              onChange={(e) =>
                setLeadForm((prev) => ({ ...prev, source: e.target.value as LeadSource }))
              }
            >
              <option value="Website">Website</option>
              <option value="Facebook Ads">Facebook Ads</option>
              <option value="Referral">Referral</option>
              <option value="Trade Fair">Trade Fair</option>
              <option value="Cold Call">Cold Call</option>
              <option value="Other">Other</option>
            </Select>

            <Select
              label="Assigned Owner"
              value={leadForm.ownerId}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, ownerId: e.target.value }))}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.teamName})
                </option>
              ))}
            </Select>
          </div>

          <CustomFieldsFormSection
            entityType="lead"
            fields={customFields}
            values={leadForm.customFields}
            onChange={(name, val) =>
              setLeadForm((prev) => ({
                ...prev,
                customFields: { ...prev.customFields, [name]: val },
              }))
            }
          />

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Notes</label>
            <textarea
              value={leadForm.notes}
              onChange={(e) => setLeadForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Initial inquiry notes, budget, timeline..."
              rows={3}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Lead
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D10: FULL LEAD DETAIL WITH TIMELINE VIEW (Screen 4 on Design Board) ---
export const LeadDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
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
  const existsInRaw = rawLeads.some((l) => l.id === id);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'timeline' | 'tasks' | 'files' | 'notes'
  >('timeline');

  // Modals
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isUnqualifyOpen, setIsUnqualifyOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLogActOpen, setIsLogActOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  // Convert form state (I06)
  const [convertOpts, setConvertOpts] = useState({
    createContact: true,
    createCompany: true,
    createDeal: true,
    dealTitle: lead ? `${lead.company} ERP Implementation` : '',
    dealValue: 1200000,
    pipelineId: pipelines[0]?.id || 'pipe-1',
  });

  const [newOwnerId, setNewOwnerId] = useState(lead?.ownerId || users[0].id);
  const [unqualifyReason, setUnqualifyReason] = useState<LossOrUnqualifyReason>('No Budget');

  // Log activity state (I02)
  const [actType, setActType] = useState<'call' | 'meeting' | 'email' | 'note'>('call');
  const [callOutcome, setCallOutcome] = useState('Interested and asked for a proposal');
  const [actDesc, setActDesc] = useState('');

  // Add task state (I01)
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('Tomorrow, 11:00 AM');

  // Edit Lead state
  const [editName, setEditName] = useState(lead?.name || '');
  const [editPhone, setEditPhone] = useState(lead?.phone || '');
  const [editEmail, setEditEmail] = useState(lead?.email || '');
  const [editCompany, setEditCompany] = useState(lead?.company || '');
  const [editNotes, setEditNotes] = useState(lead?.notes || '');
  const [newTagInput, setNewTagInput] = useState('');

  // Enforce 403 Permission Denied if record exists but is outside user's role scope (I16)
  if (!lead && existsInRaw) {
    return (
      <PermissionDenied
        title="403 — Record Outside Your Ownership Scope"
        message="Sales Executives and Managers can only inspect leads within their authorized ownership scope."
        onBack={() => navigate('/leads')}
      />
    );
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

  const handleConvertSubmit = () => {
    const res = convertLead(lead.id, {
      ...convertOpts,
      dealTitle: convertOpts.dealTitle || `${lead.company} Deal`,
    });
    setIsConvertOpen(false);
    if (res.dealId) {
      navigate(`/deals/${res.dealId}`);
    }
  };

  const handleLogActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logActivity({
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
    });
    setActDesc('');
    setIsLogActOpen(false);
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTask({
      title: taskTitle,
      dueTime: taskDue,
      dueDate: '2026-11-19',
      status: 'pending',
      priority: 'high',
      type: 'follow-up',
      assigneeId: lead.ownerId,
      assigneeName: lead.ownerName,
      relatedRecord: { type: 'lead', id: lead.id, title: lead.name },
    });
    setTaskTitle('');
    setIsAddTaskOpen(false);
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    updateLead(lead.id, {
      tags: Array.from(new Set([...(lead.tags || []), newTagInput.trim()])),
    });
    setNewTagInput('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Breadcrumb */}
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

      {/* LEAD DETAIL HEADER CARD (Matching Screen 4 on Design Board) */}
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
              <p className="text-xs text-[#667085] mt-0.5">{lead.company}</p>
              <div className="flex items-center gap-2 mt-2">
                <LeadStatusBadge status={lead.status} />
                {lead.unqualifiedReason && (
                  <Badge variant="danger" size="sm">
                    Reason: {lead.unqualifiedReason}
                  </Badge>
                )}
                <span className="text-xs text-[#667085]">· Owner: {lead.ownerName}</span>
              </div>
            </div>
          </div>

          {/* Primary Actions Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              icon={<Check className="w-3.5 h-3.5" />}
              onClick={() => {
                setConvertOpts((prev) => ({
                  ...prev,
                  dealTitle: `${lead.company} ERP Implementation`,
                }));
                setIsConvertOpen(true);
              }}
            >
              Convert
            </Button>

            {lead.status !== 'Qualified' && (
              <Button size="sm" variant="success" onClick={() => qualifyLead(lead.id)}>
                Qualify
              </Button>
            )}

            {lead.status !== 'Unqualified' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsUnqualifyOpen(true)}
              >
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
              onClick={() => {
                deleteLead(lead.id);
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

      {/* 3-COLUMN BODY (Matching Screen 4 of Design System Board) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: Lead Information & Tags (3 cols) */}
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

            {/* Custom Fields */}
            {customFields
              .filter((cf) => cf.entityType === 'lead')
              .map((cf) => (
                <div key={cf.id} className="flex justify-between pt-1 border-t border-[#F0F2FA]">
                  <span className="text-[#667085]">{cf.label}</span>
                  <span className="font-semibold text-[#18213D]">
                    {lead.customFields?.[cf.name] || '—'}
                  </span>
                </div>
              ))}
          </div>

          {/* Tags Section */}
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

        {/* CENTER COLUMN: Tab Content / Activity Timeline (6 cols) */}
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
                  onClick={() => updateLead(lead.id, { notes: editNotes })}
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
                        by {act.actorName} · {act.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* RIGHT COLUMN: Next Actions (3 cols - Matching Screen 4 of Design Board) */}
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
                    onChange={() => toggleTaskComplete(t.id)}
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
                      Due: {t.dueTime}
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

      {/* I06: ATOMIC LEAD CONVERSION WIZARD */}
      <Modal
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="Convert Lead (I06 Atomic Flow)"
        description="Creates Contact, Company, and optional Deal while preserving full lead history."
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
                    setConvertOpts((p) => ({ ...p, dealValue: Number(e.target.value) }))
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

      {/* I03: OWNER REASSIGNMENT MODAL */}
      <Modal
        isOpen={isReassignOpen}
        onClose={() => setIsReassignOpen(false)}
        title="Reassign Lead Owner (I03)"
        description="Updates ownership and records an immutable audit trail entry."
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
              onClick={() => {
                reassignLead(lead.id, newOwnerId);
                setIsReassignOpen(false);
              }}
            >
              Confirm Reassignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* I05: UNQUALIFY REASON MODAL */}
      <Modal
        isOpen={isUnqualifyOpen}
        onClose={() => setIsUnqualifyOpen(false)}
        title="Mark Lead Unqualified (I05)"
        description="A reason is mandatory when disqualifying a lead."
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
              onClick={() => {
                unqualifyLead(lead.id, unqualifyReason);
                setIsUnqualifyOpen(false);
              }}
            >
              Confirm Unqualified
            </Button>
          </div>
        </div>
      </Modal>

      {/* I02: LOG ACTIVITY MODAL */}
      <Modal
        isOpen={isLogActOpen}
        onClose={() => setIsLogActOpen(false)}
        title="Log Activity (I02)"
        description="Record a call outcome, meeting, email, or note on this lead."
      >
        <form onSubmit={handleLogActivitySubmit} className="space-y-4">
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

      {/* I01: ADD TASK MODAL */}
      <Modal
        isOpen={isAddTaskOpen}
        onClose={() => setIsAddTaskOpen(false)}
        title="Add Next Action Task (I01)"
      >
        <form onSubmit={handleAddTaskSubmit} className="space-y-4">
          <TextInput
            label="Task Title *"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="e.g. Send ERP proposal PDF"
            required
          />
          <TextInput
            label="Due Date & Time *"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Task</Button>
          </div>
        </form>
      </Modal>

      {/* D11: EDIT LEAD MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Lead Details (D11)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateLead(lead.id, {
              name: editName,
              company: editCompany,
              phone: normalizeBDPhone(editPhone),
              email: editEmail,
              notes: editNotes,
            });
            setIsEditOpen(false);
          }}
          className="space-y-4"
        >
          <TextInput
            label="Full Name *"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <TextInput
            label="Company *"
            value={editCompany}
            onChange={(e) => setEditCompany(e.target.value)}
            required
          />
          <TextInput
            label="Phone *"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            required
          />
          <TextInput
            label="Email"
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
