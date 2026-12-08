import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Badge } from '../../../shared/ui';
import { Company, Contact } from '../../../types';

export const CompanyOrgChart: React.FC<{
  company: Company;
  companyContacts: Contact[];
}> = ({ company, companyContacts }) => {
  const navigate = useNavigate();

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-[#DCE1EE]">
        <div>
          <h2 className="text-sm font-bold text-[#18213D]">
            Account 360° — Buying Committee & Stakeholder Org Chart
          </h2>
          <p className="text-xs text-[#667085]">
            Visual hierarchy of decision makers, technical evaluators, and champions inside{' '}
            <strong>{company.name}</strong>.
          </p>
        </div>
        <Badge variant="primary">{companyContacts.length} Mapped Stakeholders</Badge>
      </div>

      <div className="py-3 flex flex-col items-center">
        {/* Root Corporate Node */}
        <div className="px-5 py-3 rounded-[6px] bg-[#172348] text-white text-center shadow-md border border-[#6558DC]">
          <div className="text-xs font-bold">{company.name}</div>
          <div className="text-[10px] text-white/70">{company.industry} · HQ</div>
        </div>

        {/* Connector Line */}
        <div className="w-0.5 h-5 bg-[#6558DC]" />

        {/* Stakeholder Nodes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {companyContacts.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/contacts/${c.id}`)}
              className="p-3.5 rounded-[6px] border-2 border-[#DCE1EE] dark:border-slate-700 hover:border-[#6558DC] bg-[#F6F7FC] dark:bg-slate-800 cursor-pointer transition-all space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <Badge
                  variant={
                    c.relationshipRole === 'Decision Maker'
                      ? 'success'
                      : c.relationshipRole === 'Champion'
                      ? 'primary'
                      : 'info'
                  }
                  size="sm"
                >
                  {c.relationshipRole || 'Decision Maker'}
                </Badge>
                <span className="text-[10px] font-mono text-[#667085] dark:text-slate-300">{c.phone}</span>
              </div>
              <div className="font-bold text-xs text-[#18213D] dark:text-slate-100">{c.name}</div>
              <div className="text-[11px] text-[#667085] dark:text-slate-300">
                {c.designation || 'Director'} · {c.department || 'Executive'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
