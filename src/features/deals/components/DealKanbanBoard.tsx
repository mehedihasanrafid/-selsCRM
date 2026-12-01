import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { formatBDT, formatDate } from '../../../shared/utils/formatters';
import { Deal, Pipeline } from '../../../types';

interface DealKanbanBoardProps {
  activePipeline: Pipeline;
  filteredDeals: Deal[];
  onDragStart: (e: React.DragEvent, dealId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, targetStageId: string) => void;
  onQuickAddDealToStage: (stageId: string) => void;
}

const getHeaderTint = (stageName: string, isWon?: boolean, isLost?: boolean) => {
  if (isWon) return 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]';
  if (isLost) return 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]';
  if (stageName.includes('New') || stageName.includes('Inquiry'))
    return 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4338CA]';
  if (stageName.includes('Contacted') || stageName.includes('Scoping'))
    return 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]';
  if (stageName.includes('Proposal') || stageName.includes('Architecture'))
    return 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]';
  return 'bg-[#CCFBF1] border-[#99F6E4] text-[#0F766E]';
};

export const DealKanbanBoard: React.FC<DealKanbanBoardProps> = ({
  activePipeline,
  filteredDeals,
  onDragStart,
  onDragOver,
  onDrop,
  onQuickAddDealToStage,
}) => {
  const navigate = useNavigate();

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-3.5 min-w-[1120px]">
        {activePipeline.stages.map((stage) => {
          const stageDeals = filteredDeals.filter((d) => d.stageId === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);
          const tintClass = getHeaderTint(stage.name, stage.isWon, stage.isLost);

          return (
            <div
              key={stage.id}
              onDragOver={onDragOver}
              onDrop={(e) => onDrop(e, stage.id)}
              className="flex-1 min-w-[195px] bg-[#F0F2FA]/70 dark:bg-slate-900/60 rounded-[6px] border border-[#DCE1EE] dark:border-slate-700 p-2.5 flex flex-col max-h-[calc(100vh-245px)]"
            >
              {/* Tinted Column Header with Quick + Add Deal Button */}
              <div className={`p-2.5 rounded-[5px] border mb-2.5 ${tintClass}`}>
                <div className="font-bold text-xs flex items-center justify-between">
                  <span>
                    {stage.name} ({stageDeals.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onQuickAddDealToStage(stage.id)}
                    className="w-5 h-5 rounded bg-white/60 hover:bg-white flex items-center justify-center text-[#18213D] cursor-pointer"
                    style={{ minHeight: 20, padding: 0, border: 0 }}
                    title={`Add deal directly to ${stage.name}`}
                    aria-label={`Add deal to ${stage.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-xs font-bold">{formatBDT(stageTotal)}</span>
                  {stage.probability !== undefined && (
                    <span className="text-[10px] opacity-80 font-semibold">
                      {stage.probability}% prob
                    </span>
                  )}
                </div>
              </div>

              {/* Deal Cards */}
              <div className="space-y-2.5 overflow-y-auto flex-1 pr-0.5">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, deal.id)}
                    onClick={() => navigate(`/deals/${deal.id}`)}
                    className="bg-white dark:bg-slate-800 border border-[#DCE1EE] dark:border-slate-700 hover:border-[#6558DC] rounded-[5px] p-3 shadow-2xs cursor-pointer active:cursor-grabbing transition-all space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="text-xs font-bold text-[#18213D] dark:text-slate-100 leading-snug">
                        {deal.title}
                      </h4>
                      {deal.priority === 'high' && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#DB5867] shrink-0 mt-1"
                          title="High Priority"
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-[#667085] dark:text-slate-300 truncate">
                      {deal.companyName || 'Unlinked company'}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-[#18213D] dark:text-slate-100">
                        {formatBDT(deal.value)}
                      </span>
                      {deal.healthStatus === 'at_risk' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309]">
                          At Risk
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#667085] dark:text-slate-300 pt-1 border-t border-[#F0F2FA] dark:border-slate-700">
                      <span>{(deal.ownerName || 'Owner').split(' ')[0]}</span>
                      <span>{deal.expectedClose ? formatDate(deal.expectedClose) : 'No date'}</span>
                    </div>
                    {deal.lossReason && (
                      <div className="text-[10px] text-[#DB5867] bg-[#FFF5F5] dark:bg-red-950/50 dark:text-red-300 px-1.5 py-0.5 rounded font-semibold">
                        Lost: {deal.lossReason}
                      </div>
                    )}
                  </div>
                ))}

                {stageDeals.length === 0 && (
                  <div className="h-24 border border-dashed border-[#DCE1EE] dark:border-slate-700 rounded-[5px] flex items-center justify-center text-[11px] text-[#667085] dark:text-slate-400">
                    Drop deal here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
