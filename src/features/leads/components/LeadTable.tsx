import type { CRMContextType } from '../../../state/crm/CRMContext';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Eye, Trash2 } from 'lucide-react';
import { Card, LeadStatusBadge } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { Lead } from '../../../types';

interface LeadTableProps {
  visible: boolean;
  paginatedLeads: Lead[];
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  onPreviewLead: (id: string) => void;
  onDeleteLead: CRMContextType['deleteLead'];
}

export const LeadTable: React.FC<LeadTableProps> = ({
  visible,
  paginatedLeads,
  selectedIds,
  onToggleSelectAll,
  onToggleSelect,
  onPreviewLead,
  onDeleteLead,
}) => {
  const navigate = useNavigate();

  return (
    <Card
      noPadding
      className={`overflow-hidden ${visible ? 'hidden md:block' : 'hidden'}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
            <tr>
              <th className="py-3 px-4 w-8">
                <input
                  type="checkbox"
                  checked={
                    paginatedLeads.length > 0 &&
                    paginatedLeads.every((lead) => selectedIds.includes(lead.id))
                  }
                  aria-label="Select all leads on this page"
                  onChange={onToggleSelectAll}
                  className="rounded text-[#6558DC] cursor-pointer"
                />
              </th>
              <th className="py-3 px-3 font-semibold">Name & Title</th>
              <th className="py-3 px-3 font-semibold">Company</th>
              <th className="py-3 px-3 font-semibold">Phone</th>
              <th className="py-3 px-2 font-semibold">Source</th>
              <th className="py-3 px-2 font-semibold text-center">Score</th>
              <th className="py-3 px-3 font-semibold text-right">Est. Budget</th>
              <th className="py-3 px-3 font-semibold">Status</th>
              <th className="py-3 px-3 font-semibold">Owner</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1EE]">
            {paginatedLeads.map((l) => {
              const score = l.leadScore ?? 75;
              return (
                <tr
                  key={l.id}
                  onClick={() => navigate(`/leads/${l.id}`)}
                  className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(l.id)}
                      aria-label={`Select ${l.name}`}
                      onChange={() => onToggleSelect(l.id)}
                      className="rounded text-[#6558DC] cursor-pointer"
                    />
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-[#18213D]">{l.name}</div>
                    {l.designation && (
                      <div className="text-[11px] text-[#667085]">{l.designation}</div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#18213D]">{l.company}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#18213D]">
                    {l.phone}
                  </td>
                  <td className="py-3 px-2 text-[#667085]">{l.source}</td>
                  <td className="py-3 px-2 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        score >= 85
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : score >= 60
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#F0F2FA] text-[#667085]'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      {score}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-[#18213D]">
                    {l.estimatedBudget ? formatBDT(l.estimatedBudget) : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <LeadStatusBadge status={l.status} />
                  </td>
                  <td className="py-3 px-3 text-[#18213D] font-medium">
                    {l.ownerName.split(' ')[0]}
                  </td>
                  <td
                    className="py-3 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => onPreviewLead(l.id)}
                        className="p-1.5 text-[#6558DC] hover:bg-[#6558DC]/10 rounded cursor-pointer"
                        title="Quick Slide-over Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => await onDeleteLead(l.id)}
                        className="p-1.5 text-[#667085] hover:text-[#DB5867] rounded hover:bg-[#FFF5F5] cursor-pointer"
                        title="Soft Delete Lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
