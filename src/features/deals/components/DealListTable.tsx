import type { CRMContextType } from '../../../state/crm/CRMContext';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Card, Badge } from '../../../shared/ui';
import { formatBDT, formatDate } from '../../../shared/utils/formatters';
import { Deal, Pipeline } from '../../../types';

interface DealListTableProps {
  filteredDeals: Deal[];
  activePipeline: Pipeline;
  onDeleteDeal: CRMContextType['deleteDeal'];
}

export const DealListTable: React.FC<DealListTableProps> = ({
  filteredDeals,
  activePipeline,
  onDeleteDeal,
}) => {
  const navigate = useNavigate();

  return (
    <Card noPadding className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
            <tr>
              <th className="py-3 px-4 font-semibold">Deal Title</th>
              <th className="py-3 px-3 font-semibold">Company</th>
              <th className="py-3 px-3 font-semibold">Contact</th>
              <th className="py-3 px-3 font-semibold">Stage</th>
              <th className="py-3 px-2 font-semibold text-center">Prob %</th>
              <th className="py-3 px-3 font-semibold text-right">Value (BDT)</th>
              <th className="py-3 px-3 font-semibold">Owner</th>
              <th className="py-3 px-3 font-semibold">Expected Close</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1EE]">
            {filteredDeals.map((d) => {
              const st = activePipeline.stages.find((s) => s.id === d.stageId);
              return (
                <tr
                  key={d.id}
                  onClick={() => navigate(`/deals/${d.id}`)}
                  className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-bold text-[#18213D]">{d.title}</td>
                  <td className="py-3 px-3 text-[#667085]">{d.companyName}</td>
                  <td className="py-3 px-3 text-[#18213D]">{d.contactName}</td>
                  <td className="py-3 px-3">
                    <Badge
                      variant={
                        st?.isWon ? 'success' : st?.isLost ? 'danger' : 'primary'
                      }
                    >
                      {st?.name || d.stageId}
                    </Badge>
                  </td>
                  <td className="py-3 px-2 text-center font-semibold text-[#667085]">
                    {d.probability ?? st?.probability ?? 50}%
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-[#18213D]">
                    {formatBDT(d.value)}
                  </td>
                  <td className="py-3 px-3 text-[#18213D] font-medium">
                    {d.ownerName}
                  </td>
                  <td className="py-3 px-3 text-[#667085]">
                    {formatDate(d.expectedClose)}
                  </td>
                  <td
                    className="py-3 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={async () => await onDeleteDeal(d.id)}
                      className="p-1 text-[#667085] hover:text-[#DB5867] rounded cursor-pointer"
                      title="Soft Delete Deal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
