import {useServerList} from '../../../shared/hooks/useServerList';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  Phone,
  Globe,
  MapPin,
  Download,
  Trash2,
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge } from '../../../shared/ui';
import { exportToCSV } from '../../../shared/utils/formatters';
import { CompanyFormModal } from '../components/CompanyFormModal';

export const CompaniesPage: React.FC = () => {
  const { mode, visibleCompanies, customFields, addCompany, deleteCompany, currentUser } =
    useCRM();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const demoFiltered = visibleCompanies.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.industry.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.address.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const list = useServerList('companies',{search:searchTerm},demoFiltered);
  const filtered = list.rows;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Companies & Accounts
            </h1>
            <Badge variant="primary" size="sm">
              D15 · {list.total} Accounts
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
            onClick={() => mode === 'api' ? list.exportRows() :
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
                <span className="text-[11px] text-[#6558DC] font-semibold">
                  {c.industry}
                </span>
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
                onClick={async (e) => {
                  e.stopPropagation();
                  if ((await deleteCompany(c.id)) === false) return;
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
      {list.controls}
      <CompanyFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        customFields={customFields}
        currentUser={currentUser}
        onAddCompany={addCompany}
      />
    </div>
  );
};
