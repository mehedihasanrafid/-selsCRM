import { useEffect as useRecordEffect } from 'react';
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, AttachmentManager } from '../../../shared/ui';
import { formatDate, formatBDT } from '../../../shared/utils/formatters';
import { CompanyOrgChart } from '../components/CompanyOrgChart';

export const CompanyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { ensureRecord } = useCRM();
  useRecordEffect(() => { if (id) void ensureRecord?.('companies', id); }, [id, ensureRecord]);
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

  const company = visibleCompanies.find((c) => c.id === id);

  if (!company) {
    return (
      <Card className="max-w-md mx-auto my-12 text-center py-8 space-y-3">
        <div className="text-sm font-bold text-[#18213D]">Company Not Found</div>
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
  const totalDealValue = companyDeals.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <button
          onClick={() => navigate('/companies')}
          className="hover:text-[#6558DC] cursor-pointer"
        >
          ← Companies
        </button>
        <span>›</span>
        <span className="font-semibold text-[#18213D]">
          Account 360° — {company.name} (D16)
        </span>
      </div>

      {/* ACCOUNT 360 HEADER */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[#18213D]">{company.name}</h1>
              <Badge variant="primary">{company.industry}</Badge>
              <Badge variant="success">
                {company.accountTier || 'Enterprise'} Tier
              </Badge>
            </div>
            <p className="text-xs text-[#667085] mt-1">
              {company.address} · {company.phone} · Account Owner: {company.ownerName}
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={async () => {
              if ((await deleteCompany(company.id)) === false) return;
              navigate('/companies');
            }}
          >
            Soft Delete
          </Button>
        </div>

        {/* Account 360 KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#DCE1EE] text-xs">
          <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
            <span className="text-[#667085] block">Active Opportunity Value</span>
            <span className="text-base font-bold text-[#6558DC]">
              {formatBDT(totalDealValue || company.openDealsValue || 1200000)}
            </span>
          </div>
          <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
            <span className="text-[#667085] block">Employee Headcount</span>
            <span className="text-base font-bold text-[#18213D]">
              {company.employeeCount || '500+'}
            </span>
          </div>
          <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
            <span className="text-[#667085] block">Est. Annual Revenue</span>
            <span className="text-base font-bold text-[#28A76A]">
              {formatBDT(company.annualRevenueBDT || 150000000)}
            </span>
          </div>
          <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
            <span className="text-[#667085] block">Corporate BIN / e-TIN</span>
            <span className="text-xs font-mono font-bold text-[#18213D] mt-1 block">
              {String(company.customFields?.tin_number ?? '—')}
            </span>
          </div>
        </div>

        {/* Customer Lifecycle Journey Stepper */}
        <div className="pt-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#667085] mb-2">
            Customer Journey & Account Lifecycle Stage
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px] font-semibold">
            {[
              { step: '1. Lead Captured', done: true },
              { step: '2. Technical Scoping', done: true },
              { step: '3. Buying Committee', active: true },
              { step: '4. Active Deployment', done: false },
              { step: '5. AMC & Expansion', done: false },
            ].map((st) => (
              <div
                key={st.step}
                className={`py-2 px-2.5 rounded text-center border ${
                  st.active
                    ? 'bg-[#6558DC] text-white border-[#6558DC]'
                    : st.done
                    ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                    : 'bg-[#F0F2FA] text-[#667085] border-[#DCE1EE]'
                }`}
              >
                {st.step}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* INTERACTIVE STAKEHOLDER ORG CHART / BUYING COMMITTEE GRAPH */}
      <CompanyOrgChart company={company} companyContacts={companyContacts} />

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
                <div className="text-[11px] text-[#667085]">
                  Close: {formatDate(d.expectedClose)}
                </div>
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
