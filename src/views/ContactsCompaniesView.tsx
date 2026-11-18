import React, { useState } from 'react';
import {
  Users,
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  Building,
  Globe,
  MapPin,
  Tag,
  DollarSign,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput } from '../components/common/UIComponents';
import { formatDate, formatBDT } from '../utils/formatters';

export const ContactsView: React.FC = () => {
  const { visibleContacts, companies } = useCRM();
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = visibleContacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Contacts Directory</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Key decision-makers, stakeholders and client contacts.
          </p>
        </div>
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="p-3 border-b border-[#DCE1EE] flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search contacts..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Contact Name</th>
                <th className="py-2.5 px-3 font-semibold">Designation</th>
                <th className="py-2.5 px-3 font-semibold">Company</th>
                <th className="py-2.5 px-3 font-semibold">Phone</th>
                <th className="py-2.5 px-3 font-semibold">Email</th>
                <th className="py-2.5 px-3 font-semibold">Tags</th>
                <th className="py-2.5 px-4 font-semibold">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-[#F6F7FC] transition-colors">
                  <td className="py-3 px-4 font-semibold text-[#18213D]">{c.name}</td>
                  <td className="py-3 px-3 text-[#667085]">{c.designation || 'Executive'}</td>
                  <td className="py-3 px-3 font-medium text-[#6558DC]">{c.companyName}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">{c.phone}</td>
                  <td className="py-3 px-3 text-[#667085]">{c.email}</td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map(t => (
                        <span key={t} className="px-1.5 py-0.5 rounded text-[10px] bg-[#F0F2FA] text-[#18213D]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-[#18213D]">{c.ownerName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export const CompaniesView: React.FC = () => {
  const { visibleCompanies } = useCRM();
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = visibleCompanies.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.industry.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Companies & Accounts</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Client corporate entities, linked contacts, and contract histories.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(c => (
          <Card key={c.id} className="hover:border-[#6558DC]/40 transition-colors space-y-3">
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
                <a href={c.website} target="_blank" rel="noreferrer" className="text-[#6558DC] hover:underline truncate">
                  {c.website}
                </a>
              </div>
            </div>

            <div className="pt-2 border-t border-[#DCE1EE] flex items-center justify-between text-xs font-semibold text-[#18213D]">
              <span>{c.contactsCount} Contacts</span>
              <span>{c.dealsCount} Active Deals</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
