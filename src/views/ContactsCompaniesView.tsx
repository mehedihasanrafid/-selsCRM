import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  Globe,
  MapPin,
  Download,
  GitMerge,
  Trash2,
  Edit,
  Briefcase,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  DuplicateMatchAlert,
  CustomFieldsFormSection,
  AttachmentManager,
  PermissionDenied,
} from '../components/common/UIComponents';
import { formatDate, formatBDT, exportToCSV, normalizeBDPhone } from '../utils/formatters';

// --- D12: CONTACTS LIST VIEW ---
export const ContactsView: React.FC = () => {
  const {
    visibleContacts,
    visibleCompanies,
    users,
    customFields,
    addContact,
    deleteContact,
    mergeContacts,
    checkDuplicate,
    currentUser,
  } = useCRM();

  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isMergeOpen, setIsMergeOpen] = useState(false);

  // Add Contact Form (D14)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: visibleCompanies[0]?.name || 'Apex Industries Ltd.',
    designation: 'Director',
    tags: 'Decision Maker',
    ownerId: currentUser.id,
    customFields: {} as Record<string, any>,
  });

  // Merge Contacts State (I09)
  const [primaryId, setPrimaryId] = useState(visibleContacts[0]?.id || '');
  const [secondaryId, setSecondaryId] = useState(visibleContacts[1]?.id || '');
  const [survivingFieldChoice, setSurvivingFieldChoice] = useState<'primary' | 'secondary'>(
    'primary'
  );

  const duplicateMatch = checkDuplicate(form.phone, form.email);

  const filtered = visibleContacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm)
  );

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = users.find((u) => u.id === form.ownerId) || currentUser;
    const comp = visibleCompanies.find(
      (c) => c.name.toLowerCase() === form.companyName.toLowerCase()
    );
    addContact({
      name: form.name,
      phone: normalizeBDPhone(form.phone),
      email: form.email,
      companyId: comp?.id,
      companyName: form.companyName,
      designation: form.designation,
      tags: form.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ownerId: owner.id,
      ownerName: owner.name,
      customFields: form.customFields,
    });
    setIsAddOpen(false);
    setForm({
      name: '',
      phone: '',
      email: '',
      companyName: visibleCompanies[0]?.name || '',
      designation: '',
      tags: 'Decision Maker',
      ownerId: currentUser.id,
      customFields: {},
    });
  };

  const handleExecuteMerge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryId || !secondaryId || primaryId === secondaryId) return;
    const p = visibleContacts.find((c) => c.id === primaryId);
    const s = visibleContacts.find((c) => c.id === secondaryId);
    if (!p || !s) return;

    const chosen = survivingFieldChoice === 'primary' ? p : s;
    mergeContacts(primaryId, secondaryId, {
      name: chosen.name,
      phone: chosen.phone,
      email: chosen.email,
      companyName: chosen.companyName,
    });
    setIsMergeOpen(false);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Contacts Directory
            </h1>
            <Badge variant="primary" size="sm">
              D12 · {filtered.length} Contacts
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Key decision-makers, stakeholders, and duplicate merge management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visibleContacts.length >= 2 && (
            <Button
              size="sm"
              variant="outline"
              icon={<GitMerge className="w-3.5 h-3.5" />}
              onClick={() => {
                setPrimaryId(visibleContacts[0]?.id || '');
                setSecondaryId(visibleContacts[1]?.id || '');
                setIsMergeOpen(true);
              }}
            >
              Merge Duplicates (I09)
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() =>
              exportToCSV(
                'salesdesk_contacts.csv',
                filtered.map((c) => ({
                  Name: c.name,
                  Designation: c.designation || '',
                  Company: c.companyName,
                  Phone: c.phone,
                  Email: c.email,
                  Owner: c.ownerName,
                }))
              )
            }
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddOpen(true)}
          >
            Add Contact
          </Button>
        </div>
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="p-3.5 border-b border-[#DCE1EE] flex items-center justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search contacts by name, phone, email, or company..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
            />
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Contact Name</th>
                <th className="py-3 px-3 font-semibold">Designation</th>
                <th className="py-3 px-3 font-semibold">Company</th>
                <th className="py-3 px-3 font-semibold">Phone</th>
                <th className="py-3 px-3 font-semibold">Email</th>
                <th className="py-3 px-3 font-semibold">Tags</th>
                <th className="py-3 px-3 font-semibold">Owner</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/contacts/${c.id}`)}
                  className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-semibold text-[#18213D]">{c.name}</td>
                  <td className="py-3 px-3 text-[#667085]">{c.designation || 'Executive'}</td>
                  <td className="py-3 px-3 font-medium text-[#6558DC]">{c.companyName}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">{c.phone}</td>
                  <td className="py-3 px-3 text-[#667085]">{c.email}</td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded text-[10px] bg-[#F0F2FA] text-[#18213D]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#18213D]">{c.ownerName}</td>
                  <td
                    className="py-3 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => deleteContact(c.id)}
                      className="p-1 text-[#667085] hover:text-[#DB5867] rounded cursor-pointer"
                      title="Soft Delete Contact"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Record Cards */}
        <div className="md:hidden divide-y divide-[#DCE1EE]">
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/contacts/${c.id}`)}
              className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-[#F6F7FC]"
            >
              <div>
                <div className="text-xs font-bold text-[#18213D]">{c.name}</div>
                <div className="text-[11px] text-[#6558DC] font-medium">{c.companyName}</div>
                <div className="text-[11px] font-mono text-[#667085] mt-0.5">{c.phone}</div>
              </div>
              <Badge variant="neutral" size="sm">
                {c.ownerName.split(' ')[0]}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* D14: ADD CONTACT MODAL */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add New Contact (D14)"
        description="Checks cross-contact and cross-lead phone/email uniqueness."
      >
        <form onSubmit={handleCreateContact} className="space-y-4">
          <DuplicateMatchAlert match={duplicateMatch} />
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Full Name *"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
            <TextInput
              label="Designation"
              value={form.designation}
              onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Phone (+880) *"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              required
            />
            <TextInput
              label="Email *"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <TextInput
            label="Related Company *"
            value={form.companyName}
            onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
            required
          />
          <TextInput
            label="Tags (comma-separated)"
            value={form.tags}
            onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
          />
          <CustomFieldsFormSection
            entityType="contact"
            fields={customFields}
            values={form.customFields}
            onChange={(name, val) =>
              setForm((p) => ({ ...p, customFields: { ...p.customFields, [name]: val } }))
            }
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Contact</Button>
          </div>
        </form>
      </Modal>

      {/* I09: MERGE CONTACTS MODAL */}
      <Modal
        isOpen={isMergeOpen}
        onClose={() => setIsMergeOpen(false)}
        title="Merge Duplicate Contacts (I09)"
        description="Compare duplicate records, choose surviving values, and retain combined histories."
      >
        <form onSubmit={handleExecuteMerge} className="space-y-4 text-xs">
          <Select
            label="Primary Record (Surviving ID)"
            value={primaryId}
            onChange={(e) => setPrimaryId(e.target.value)}
          >
            {visibleContacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.companyName} ({c.phone})
              </option>
            ))}
          </Select>

          <Select
            label="Duplicate Record (Will Be Merged Into Primary)"
            value={secondaryId}
            onChange={(e) => setSecondaryId(e.target.value)}
          >
            {visibleContacts
              .filter((c) => c.id !== primaryId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.companyName} ({c.phone})
                </option>
              ))}
          </Select>

          <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] space-y-2">
            <div className="font-bold text-[#18213D]">Choose Surviving Field Values:</div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={survivingFieldChoice === 'primary'}
                onChange={() => setSurvivingFieldChoice('primary')}
              />
              <span>Keep Primary Record's Name, Phone & Email (combine all tags & deals)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={survivingFieldChoice === 'secondary'}
                onChange={() => setSurvivingFieldChoice('secondary')}
              />
              <span>Overwrite with Duplicate Record's Name, Phone & Email</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsMergeOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm Contact Merge
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D13: CONTACT DETAIL VIEW ---
export const ContactDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    visibleContacts,
    rawContacts,
    visibleDeals,
    visibleActivities,
    updateContact,
    deleteContact,
  } = useCRM();

  const contact = visibleContacts.find((c) => c.id === id);
  const existsInRaw = rawContacts.some((c) => c.id === id);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(contact?.name || '');
  const [editPhone, setEditPhone] = useState(contact?.phone || '');
  const [editEmail, setEditEmail] = useState(contact?.email || '');

  if (!contact && existsInRaw) {
    return <PermissionDenied onBack={() => navigate('/contacts')} />;
  }

  if (!contact) {
    return (
      <Card className="max-w-md mx-auto my-12 text-center py-8 space-y-3">
        <div className="text-sm font-bold">Contact Not Found</div>
        <Button size="sm" onClick={() => navigate('/contacts')}>
          Back to Contacts
        </Button>
      </Card>
    );
  }

  const relatedDeals = visibleDeals.filter(
    (d) => d.contactId === contact.id || d.companyName === contact.companyName
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button onClick={() => navigate('/contacts')} className="hover:text-[#6558DC] cursor-pointer">
          ← Contacts
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">{contact.name} (D13)</span>
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#6558DC]/15 text-[#6558DC] font-bold flex items-center justify-center">
            {contact.name
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#18213D]">{contact.name}</h1>
            <p className="text-xs text-[#667085]">
              {contact.designation || 'Stakeholder'} at{' '}
              <button
                onClick={() =>
                  contact.companyId && navigate(`/companies/${contact.companyId}`)
                }
                className="text-[#6558DC] font-semibold hover:underline cursor-pointer"
              >
                {contact.companyName}
              </button>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Edit className="w-3.5 h-3.5" />}
            onClick={() => {
              setEditName(contact.name);
              setEditPhone(contact.phone);
              setEditEmail(contact.email);
              setIsEditOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => {
              deleteContact(contact.id);
              navigate('/contacts');
            }}
          >
            Delete
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="space-y-3 text-xs h-fit">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Contact Details
          </h2>
          <div className="flex justify-between">
            <span className="text-[#667085]">Phone</span>
            <span className="font-mono font-semibold">{contact.phone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Email</span>
            <span className="text-[#6558DC]">{contact.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Owner</span>
            <span className="font-semibold">{contact.ownerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Created</span>
            <span>{formatDate(contact.created)}</span>
          </div>
        </Card>

        <Card className="md:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Related Deals ({relatedDeals.length})
          </h2>
          <div className="space-y-2">
            {relatedDeals.map((d) => (
              <div
                key={d.id}
                onClick={() => navigate(`/deals/${d.id}`)}
                className="p-3 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] flex items-center justify-between text-xs cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">{d.title}</div>
                  <div className="text-[11px] text-[#667085]">
                    Expected Close: {formatDate(d.expectedClose)}
                  </div>
                </div>
                <span className="font-bold text-[#28A76A]">{formatBDT(d.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Contact (D14)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateContact(contact.id, {
              name: editName,
              phone: editPhone,
              email: editEmail,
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
            label="Phone *"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            required
          />
          <TextInput
            label="Email *"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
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

// --- D15: COMPANIES LIST VIEW ---
export const CompaniesView: React.FC = () => {
  const { visibleCompanies, customFields, addCompany, deleteCompany, currentUser } = useCRM();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [compForm, setCompForm] = useState({
    name: '',
    industry: 'Manufacturing',
    phone: '',
    email: '',
    website: '',
    address: 'Dhaka, Bangladesh',
    customFields: {} as Record<string, any>,
  });

  const filtered = visibleCompanies.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.industry.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    addCompany({
      ...compForm,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
    });
    setIsAddOpen(false);
    setCompForm({
      name: '',
      industry: 'Manufacturing',
      phone: '',
      email: '',
      website: '',
      address: 'Dhaka, Bangladesh',
      customFields: {},
    });
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Companies & Accounts
            </h1>
            <Badge variant="primary" size="sm">
              D15 · {filtered.length} Accounts
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Corporate accounts, linked contacts, deals, and document attachments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() =>
              exportToCSV(
                'salesdesk_companies.csv',
                filtered.map((c) => ({
                  Company: c.name,
                  Industry: c.industry,
                  Phone: c.phone,
                  Email: c.email,
                  Address: c.address,
                  Contacts: c.contactsCount,
                  Deals: c.dealsCount,
                }))
              )
            }
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddOpen(true)}
          >
            Add Company
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search companies by name, industry, or address..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <Card
            key={c.id}
            onClick={() => navigate(`/companies/${c.id}`)}
            className="hover:border-[#6558DC] transition-all space-y-3 cursor-pointer"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-[#18213D]">{c.name}</h3>
                <span className="text-[11px] text-[#6558DC] font-semibold">{c.industry}</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#6558DC]/10 flex items-center justify-center text-[#6558DC]">
                <Building2 className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[#667085] pt-2 border-t border-[#F0F2FA]">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#667085]" />
                <span className="truncate">{c.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#667085]" />
                <span>{c.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#667085]" />
                <span className="text-[#6558DC] truncate">{c.website}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[#DCE1EE] flex items-center justify-between text-xs font-semibold text-[#18213D]">
              <span>{c.contactsCount} Contacts</span>
              <span>{c.dealsCount} Active Deals</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCompany(c.id);
                }}
                className="text-[#667085] hover:text-[#DB5867] p-1"
                title="Soft Delete Company"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* D17: ADD COMPANY MODAL */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add New Company (D17)"
      >
        <form onSubmit={handleCreateCompany} className="space-y-4">
          <TextInput
            label="Company Name *"
            value={compForm.name}
            onChange={(e) => setCompForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Beximco Synthetics Ltd."
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Industry *"
              value={compForm.industry}
              onChange={(e) => setCompForm((p) => ({ ...p, industry: e.target.value }))}
              required
            />
            <TextInput
              label="Phone (+880) *"
              value={compForm.phone}
              onChange={(e) => setCompForm((p) => ({ ...p, phone: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Corporate Email"
              type="email"
              value={compForm.email}
              onChange={(e) => setCompForm((p) => ({ ...p, email: e.target.value }))}
            />
            <TextInput
              label="Website"
              value={compForm.website}
              onChange={(e) => setCompForm((p) => ({ ...p, website: e.target.value }))}
              placeholder="https://company.com.bd"
            />
          </div>
          <TextInput
            label="Corporate Address"
            value={compForm.address}
            onChange={(e) => setCompForm((p) => ({ ...p, address: e.target.value }))}
          />
          <CustomFieldsFormSection
            entityType="company"
            fields={customFields}
            values={compForm.customFields}
            onChange={(name, val) =>
              setCompForm((p) => ({
                ...p,
                customFields: { ...p.customFields, [name]: val },
              }))
            }
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Company</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D16: COMPANY DETAIL VIEW ---
export const CompanyDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    visibleCompanies,
    visibleContacts,
    visibleDeals,
    attachments,
    uploadAttachment,
    deleteAttachment,
    deleteCompany,
  } = useCRM();

  const company = visibleCompanies.find((c) => c.id === id) || visibleCompanies[0];

  if (!company) {
    return (
      <Card className="max-w-md mx-auto my-12 text-center py-8">
        <Button size="sm" onClick={() => navigate('/companies')}>
          Back to Companies
        </Button>
      </Card>
    );
  }

  const companyContacts = visibleContacts.filter(
    (c) => c.companyId === company.id || c.companyName === company.name
  );
  const companyDeals = visibleDeals.filter(
    (d) => d.companyId === company.id || d.companyName === company.name
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button onClick={() => navigate('/companies')} className="hover:text-[#6558DC] cursor-pointer">
          ← Companies
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">{company.name} (D16)</span>
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-[#18213D]">{company.name}</h1>
            <Badge variant="primary">{company.industry}</Badge>
          </div>
          <p className="text-xs text-[#667085] mt-1">
            {company.address} · {company.phone} · Owner: {company.ownerName}
          </p>
        </div>
        <Button
          size="sm"
          variant="danger"
          icon={<Trash2 className="w-3.5 h-3.5" />}
          onClick={() => {
            deleteCompany(company.id);
            navigate('/companies');
          }}
        >
          Soft Delete
        </Button>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Linked Contacts ({companyContacts.length})
          </h2>
          {companyContacts.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/contacts/${c.id}`)}
              className="p-3 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] flex items-center justify-between text-xs cursor-pointer"
            >
              <div>
                <div className="font-bold text-[#18213D]">{c.name}</div>
                <div className="text-[11px] text-[#667085]">{c.designation}</div>
              </div>
              <span className="font-mono text-[11px]">{c.phone}</span>
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-[#18213D] pb-2 border-b border-[#DCE1EE]">
            Linked Deals ({companyDeals.length})
          </h2>
          {companyDeals.map((d) => (
            <div
              key={d.id}
              onClick={() => navigate(`/deals/${d.id}`)}
              className="p-3 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] flex items-center justify-between text-xs cursor-pointer"
            >
              <div>
                <div className="font-bold text-[#18213D]">{d.title}</div>
                <div className="text-[11px] text-[#667085]">Close: {formatDate(d.expectedClose)}</div>
              </div>
              <span className="font-bold text-[#28A76A]">{formatBDT(d.value)}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* I10: COMPANY FILE ATTACHMENTS (10 MB LIMIT) */}
      <Card>
        <AttachmentManager
          entityType="company"
          entityId={company.id}
          attachments={attachments}
          onUpload={uploadAttachment}
          onDelete={deleteAttachment}
        />
      </Card>
    </div>
  );
};
