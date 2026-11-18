import React, { useState } from 'react';
import {
  Search,
  Plus,
  FileSpreadsheet,
  Filter,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Building,
  Phone,
  Mail,
  MoreVertical,
  AlertTriangle,
  ArrowRight,
  Clock,
  Sparkles,
  Edit,
  User,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select, LeadStatusBadge } from '../components/common/UIComponents';
import { formatDate } from '../utils/formatters';
import { Lead, LeadStatus, LeadSource } from '../types';

export const LeadsView: React.FC = () => {
  const {
    visibleLeads,
    users,
    addLead,
    qualifyLead,
    unqualifyLead,
    reassignLead,
    convertLead,
    deleteLead,
    currentUser,
  } = useCRM();

  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isUnqualifyModalOpen, setIsUnqualifyModalOpen] = useState(false);
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);

  // Add Lead Form State
  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    source: 'Website' as LeadSource,
    ownerId: currentUser.id,
    notes: '',
  });
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Selected Lead for Detail or Action
  const activeLead = visibleLeads.find(l => l.id === selectedLeadId) || visibleLeads[0];

  // Convert Options
  const [convertOptions, setConvertOptions] = useState({
    createContact: true,
    createCompany: true,
    createDeal: true,
    dealTitle: '',
    dealValue: 1200000,
  });

  // Unqualify Reason
  const [unqualifyReason, setUnqualifyReason] = useState<Lead['unqualifiedReason']>('No Budget');
  const [newOwnerId, setNewOwnerId] = useState(users[0]?.id || '');

  // Filtering
  const filteredLeads = visibleLeads.filter(l => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    const matchesSource = sourceFilter === 'All' || l.source === sourceFilter;
    const matchesOwner = ownerFilter === 'All' || l.ownerId === ownerFilter;
    return matchesSearch && matchesStatus && matchesSource && matchesOwner;
  });

  const handlePhoneChange = (val: string) => {
    setLeadForm(prev => ({ ...prev, phone: val }));
    // Quick duplicate check on input
    if (val.length > 5 && visibleLeads.some(l => l.phone.includes(val))) {
      setDuplicateWarning(`A lead with phone "${val}" already exists in the system.`);
    } else {
      setDuplicateWarning(null);
    }
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users.find(u => u.id === leadForm.ownerId) || currentUser;
    const result = addLead({
      name: leadForm.name,
      company: leadForm.company,
      phone: leadForm.phone,
      email: leadForm.email,
      source: leadForm.source,
      status: 'New',
      ownerId: owner.id,
      ownerName: owner.name,
      notes: leadForm.notes,
    });

    if (result.duplicate) {
      alert('Note: Lead saved, but phone or email matched an existing record!');
    }

    setIsAddModalOpen(false);
    setLeadForm({
      name: '',
      company: '',
      phone: '',
      email: '',
      source: 'Website',
      ownerId: currentUser.id,
      notes: '',
    });
    setDuplicateWarning(null);
  };

  const handleExecuteConvert = () => {
    if (!activeLead) return;
    convertLead(activeLead.id, {
      ...convertOptions,
      dealTitle: convertOptions.dealTitle || `${activeLead.company} Project`,
    });
    setIsConvertModalOpen(false);
  };

  const handleExecuteUnqualify = () => {
    if (!activeLead) return;
    unqualifyLead(activeLead.id, unqualifyReason);
    setIsUnqualifyModalOpen(false);
  };

  const handleExecuteReassign = () => {
    if (!activeLead) return;
    reassignLead(activeLead.id, newOwnerId);
    setIsReassignModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Leads</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Manage, qualify and convert incoming customer leads into pipeline opportunities.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
          >
            Import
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

      {/* FILTER & SEARCH TOOLBAR */}
      <Card noPadding className="p-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone, email or company..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[#667085] font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2 py-1 text-xs font-semibold text-[#18213D] focus:outline-none"
              >
                <option value="All">All</option>
                <option value="Qualified">Qualified</option>
                <option value="Contacted">Contacted</option>
                <option value="New">New</option>
                <option value="Unqualified">Unqualified</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#667085] font-medium">Source:</span>
              <select
                value={sourceFilter}
                onChange={e => setSourceFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2 py-1 text-xs font-semibold text-[#18213D] focus:outline-none"
              >
                <option value="All">All Sources</option>
                <option value="Website">Website</option>
                <option value="Facebook Ads">Facebook Ads</option>
                <option value="Referral">Referral</option>
                <option value="Trade Fair">Trade Fair</option>
                <option value="Cold Call">Cold Call</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#667085] font-medium">Owner:</span>
              <select
                value={ownerFilter}
                onChange={e => setOwnerFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2 py-1 text-xs font-semibold text-[#18213D] focus:outline-none"
              >
                <option value="All">All Owners</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* LEADS DATA TABLE & DETAIL DRAWER LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* LEADS TABLE (2 Cols on xl) */}
        <div className="xl:col-span-2">
          <Card noPadding className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                  <tr>
                    <th className="py-2.5 px-3 w-8">
                      <input type="checkbox" className="rounded text-[#6558DC]" />
                    </th>
                    <th className="py-2.5 px-3 font-semibold">Name</th>
                    <th className="py-2.5 px-3 font-semibold">Company</th>
                    <th className="py-2.5 px-3 font-semibold">Phone</th>
                    <th className="py-2.5 px-3 font-semibold">Source</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Owner</th>
                    <th className="py-2.5 px-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE1EE]">
                  {filteredLeads.map(l => (
                    <tr
                      key={l.id}
                      onClick={() => setSelectedLeadId(l.id)}
                      className={`hover:bg-[#F6F7FC] cursor-pointer transition-colors ${
                        activeLead?.id === l.id ? 'bg-[#6558DC]/5' : ''
                      }`}
                    >
                      <td className="py-3 px-3" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" className="rounded text-[#6558DC]" />
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#18213D]">{l.name}</td>
                      <td className="py-3 px-3 text-[#667085]">{l.company}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">{l.phone}</td>
                      <td className="py-3 px-3 text-[#667085]">{l.source}</td>
                      <td className="py-3 px-3">
                        <LeadStatusBadge status={l.status} />
                      </td>
                      <td className="py-3 px-3 text-[#18213D] font-medium">{l.ownerName}</td>
                      <td className="py-3 px-3 text-[#667085] text-[11px]">{formatDate(l.created)}</td>
                    </tr>
                  ))}
                  {filteredLeads.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#667085]">
                        No leads match your filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-3 bg-white border-t border-[#DCE1EE] flex items-center justify-between text-xs text-[#667085]">
              <span>Showing 1–{filteredLeads.length} of 248 leads</span>
              <div className="flex items-center gap-1">
                <button className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC] disabled:opacity-50">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button className="px-2 py-0.5 bg-[#6558DC] text-white rounded font-medium">1</button>
                <button className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">2</button>
                <button className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">3</button>
                <span className="px-1">...</span>
                <button className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">50</button>
                <button className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* LEAD DETAIL & TIMELINE PANEL (Matching Screen 4 on Design Board) */}
        {activeLead && (
          <div className="xl:col-span-1">
            <Card className="space-y-4">
              {/* Header with Avatar & Primary Actions */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#6558DC]/10 text-[#6558DC] font-bold flex items-center justify-center text-sm">
                    {activeLead.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#18213D] leading-tight">{activeLead.name}</h3>
                    <p className="text-xs text-[#667085]">{activeLead.company}</p>
                    <div className="mt-1">
                      <LeadStatusBadge status={activeLead.status} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {activeLead.status !== 'Qualified' && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => qualifyLead(activeLead.id)}
                    >
                      Qualify
                    </Button>
                  )}
                  {activeLead.status === 'Qualified' && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<ArrowRight className="w-3.5 h-3.5" />}
                      onClick={() => setIsConvertModalOpen(true)}
                    >
                      Convert
                    </Button>
                  )}
                </div>
              </div>

              {/* Action Buttons Bar */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#DCE1EE] text-xs">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsReassignModalOpen(true)}
                >
                  Reassign
                </Button>
                {activeLead.status !== 'Unqualified' && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-[#DB5867] hover:bg-[#FFF5F5]"
                    onClick={() => setIsUnqualifyModalOpen(true)}
                  >
                    Unqualify
                  </Button>
                )}
              </div>

              {/* Contact Info */}
              <div className="space-y-2 text-xs pt-2 border-t border-[#DCE1EE]">
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Phone:</span>
                  <span className="font-semibold text-[#18213D]">{activeLead.phone}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Email:</span>
                  <span className="font-medium text-[#6558DC]">{activeLead.email}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Source:</span>
                  <span className="font-medium text-[#18213D]">{activeLead.source}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Owner:</span>
                  <span className="font-semibold text-[#18213D]">{activeLead.ownerName}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Created:</span>
                  <span className="text-[#18213D]">{formatDate(activeLead.created)}</span>
                </div>

                {activeLead.tags && activeLead.tags.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[#667085] block mb-1.5">Tags:</span>
                    <div className="flex flex-wrap gap-1">
                      {activeLead.tags.map(t => (
                        <span key={t} className="px-2 py-0.5 bg-[#F0F2FA] text-[#18213D] rounded text-[11px] font-medium">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Activity Timeline Stream */}
              <div className="pt-3 border-t border-[#DCE1EE]">
                <h4 className="text-xs font-bold text-[#18213D] mb-2.5">Activity Timeline</h4>
                <div className="space-y-3 text-xs">
                  <div className="relative pl-5 border-l-2 border-[#6558DC] space-y-0.5">
                    <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#6558DC]" />
                    <div className="font-semibold text-[#18213D]">Stage changed to {activeLead.status}</div>
                    <p className="text-[11px] text-[#667085]">Updated by {currentUser.name}</p>
                    <span className="text-[10px] text-[#667085]">Today, 10:24 AM</span>
                  </div>

                  <div className="relative pl-5 border-l-2 border-[#DCE1EE] space-y-0.5">
                    <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#3B82F6]" />
                    <div className="font-semibold text-[#18213D]">Call — Initial Scoping</div>
                    <p className="text-[11px] text-[#667085]">{activeLead.notes || 'Inquired about enterprise licenses.'}</p>
                    <span className="text-[10px] text-[#667085]">Nov 17, 2026, 10:20 AM</span>
                  </div>

                  <div className="relative pl-5 border-l-2 border-[#DCE1EE] space-y-0.5">
                    <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#28A76A]" />
                    <div className="font-semibold text-[#18213D]">Lead created from {activeLead.source}</div>
                    <span className="text-[10px] text-[#667085]">{formatDate(activeLead.created)}</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* ADD LEAD MODAL (D11 / I04 Duplicate Check) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Lead"
        description="Capture incoming lead details with automatic duplicate detection."
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          {duplicateWarning && (
            <div className="p-3 bg-[#FFF5F5] border border-[#DB5867]/30 rounded-[5px] flex items-start gap-2.5 text-xs text-[#DB5867]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          <TextInput
            label="Contact Name *"
            value={leadForm.name}
            onChange={e => setLeadForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Tanvir Hasan"
            required
          />

          <TextInput
            label="Company Name *"
            value={leadForm.company}
            onChange={e => setLeadForm(prev => ({ ...prev, company: e.target.value }))}
            placeholder="e.g. Apex Industries Ltd."
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Phone Number (+880) *"
              value={leadForm.phone}
              onChange={e => handlePhoneChange(e.target.value)}
              placeholder="01712-345678"
              required
            />
            <TextInput
              label="Email Address"
              type="email"
              value={leadForm.email}
              onChange={e => setLeadForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="tanvir@apex.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Lead Source"
              value={leadForm.source}
              onChange={e => setLeadForm(prev => ({ ...prev, source: e.target.value as LeadSource }))}
            >
              <option value="Website">Website</option>
              <option value="Facebook Ads">Facebook Ads</option>
              <option value="Referral">Referral</option>
              <option value="Trade Fair">Trade Fair</option>
              <option value="Cold Call">Cold Call</option>
              <option value="Other">Other</option>
            </Select>

            <Select
              label="Assign Owner"
              value={leadForm.ownerId}
              onChange={e => setLeadForm(prev => ({ ...prev, ownerId: e.target.value }))}
            >
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.teamName})</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Initial Notes</label>
            <textarea
              value={leadForm.notes}
              onChange={e => setLeadForm(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Requirements, budget discussion, or timeline..."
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

      {/* LEAD CONVERSION WIZARD MODAL (I06) */}
      <Modal
        isOpen={isConvertModalOpen}
        onClose={() => setIsConvertModalOpen(false)}
        title="Convert Lead into Opportunity"
        description="Atomically create Contact, Company, and an active Deal in your pipeline."
      >
        <div className="space-y-4">
          <div className="p-3 bg-[#F0F2FA] rounded-[5px] text-xs">
            Converting lead <strong>{activeLead?.name}</strong> from <strong>{activeLead?.company}</strong>.
          </div>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={convertOptions.createContact}
                onChange={e => setConvertOptions(prev => ({ ...prev, createContact: e.target.checked }))}
                className="rounded text-[#6558DC]"
              />
              <span className="font-semibold text-[#18213D]">Create new Contact: {activeLead?.name}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={convertOptions.createCompany}
                onChange={e => setConvertOptions(prev => ({ ...prev, createCompany: e.target.checked }))}
                className="rounded text-[#6558DC]"
              />
              <span className="font-semibold text-[#18213D]">Create new Company: {activeLead?.company}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={convertOptions.createDeal}
                onChange={e => setConvertOptions(prev => ({ ...prev, createDeal: e.target.checked }))}
                className="rounded text-[#6558DC]"
              />
              <span className="font-semibold text-[#18213D]">Create active Deal in Pipeline</span>
            </label>
          </div>

          {convertOptions.createDeal && (
            <div className="space-y-3 pt-2 border-t border-[#DCE1EE]">
              <TextInput
                label="Deal Title"
                value={convertOptions.dealTitle}
                onChange={e => setConvertOptions(prev => ({ ...prev, dealTitle: e.target.value }))}
                placeholder={`${activeLead?.company} ERP Implementation`}
              />
              <TextInput
                label="Estimated Value (BDT ৳)"
                type="number"
                value={convertOptions.dealValue}
                onChange={e => setConvertOptions(prev => ({ ...prev, dealValue: Number(e.target.value) }))}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsConvertModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleExecuteConvert}>
              Convert Now
            </Button>
          </div>
        </div>
      </Modal>

      {/* UNQUALIFY REASON MODAL (I05) */}
      <Modal
        isOpen={isUnqualifyModalOpen}
        onClose={() => setIsUnqualifyModalOpen(false)}
        title="Mark Lead as Unqualified"
        description="A disqualification reason is mandatory per business requirements."
      >
        <div className="space-y-4">
          <Select
            label="Disqualification Reason *"
            value={unqualifyReason}
            onChange={e => setUnqualifyReason(e.target.value as any)}
          >
            <option value="No Budget">No Budget Approved</option>
            <option value="Price">Price Too High</option>
            <option value="Competitor">Chose Competitor</option>
            <option value="No Response">Client Unresponsive</option>
            <option value="Other">Other (Special Reason)</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsUnqualifyModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleExecuteUnqualify}>
              Confirm Unqualify
            </Button>
          </div>
        </div>
      </Modal>

      {/* REASSIGN OWNER MODAL (I03) */}
      <Modal
        isOpen={isReassignModalOpen}
        onClose={() => setIsReassignModalOpen(false)}
        title="Reassign Lead Ownership"
        description="Select a team member to take ownership. Audit history will be updated."
      >
        <div className="space-y-4">
          <Select
            label="New Assigned Owner *"
            value={newOwnerId}
            onChange={e => setNewOwnerId(e.target.value)}
          >
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.role.toUpperCase()} ({u.teamName})
              </option>
            ))}
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsReassignModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleExecuteReassign}>
              Confirm Reassignment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
