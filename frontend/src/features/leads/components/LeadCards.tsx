import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, LeadStatusBadge } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { Lead } from '../../../types';

export const LeadCards: React.FC<{ paginatedLeads: Lead[] }> = ({ paginatedLeads }) => {
  const navigate = useNavigate();

  return (
    <div className="md:hidden space-y-2.5">
      {paginatedLeads.map((l) => (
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
            <div className="text-[10px] font-bold text-[#18213D]">
              {l.estimatedBudget ? formatBDT(l.estimatedBudget) : ''}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
