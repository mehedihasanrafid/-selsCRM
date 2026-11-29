import {useServerList} from '../../../shared/hooks/useServerList';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, GitMerge, Trash2 } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { exportToCSV } from '../../../shared/utils/formatters';
import { ContactFormModal } from '../components/ContactFormModal';
import { ContactMergeModal } from '../components/ContactMergeModal';

export const ContactsPage: React.FC = () => {
  const {
    mode,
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

  const demoFiltered = visibleContacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm)
  );
  const list = useServerList('contacts',{search:searchTerm},demoFiltered);
  const filtered = list.rows;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Contacts Directory
            </h1>
            <Badge variant="primary" size="sm">
              D12 · {list.total} Contacts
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
              onClick={() => setIsMergeOpen(true)}
            >
              Merge Duplicates (I09)
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => mode === 'api' ? list.exportRows() :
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
                      onClick={async () => await deleteContact(c.id)}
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
      {list.controls}
      <ContactFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        visibleCompanies={visibleCompanies}
        users={users}
        currentUser={currentUser}
        customFields={customFields}
        checkDuplicate={checkDuplicate}
        onAddContact={addContact}
      />

      {/* I09: MERGE CONTACTS MODAL */}
      <ContactMergeModal
        isOpen={isMergeOpen}
        onClose={() => setIsMergeOpen(false)}
        visibleContacts={visibleContacts}
        onMergeContacts={mergeContacts}
      />
    </div>
  );
};
