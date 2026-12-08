import React from 'react';
import { TrendingUp, Target, Trophy, Sparkles } from 'lucide-react';
import { formatBDT } from '../../../shared/utils/formatters';

interface DealPipelineSummaryProps {
  totalPipelineValue: number;
  weightedForecastValue: number;
  wonValue: number;
  avgDealSize: number;
  filteredDealsCount: number;
}

export const DealPipelineSummary: React.FC<DealPipelineSummaryProps> = ({
  totalPipelineValue,
  weightedForecastValue,
  wonValue,
  avgDealSize,
  filteredDealsCount,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <div className="bg-white dark:bg-slate-800 border border-[#DCE1EE] dark:border-slate-700 rounded-[6px] px-4 py-2.5 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#667085] dark:text-slate-300">Total Pipeline Value</div>
          <div className="text-sm font-bold text-[#18213D] dark:text-slate-100">
            {formatBDT(totalPipelineValue)}
          </div>
        </div>
        <TrendingUp className="w-4 h-4 text-[#6558DC]" />
      </div>
      <div className="bg-white dark:bg-slate-800 border border-[#DCE1EE] dark:border-slate-700 rounded-[6px] px-4 py-2.5 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#667085] dark:text-slate-300">Weighted Forecast (Prob %)</div>
          <div className="text-sm font-bold text-[#3B82F6] dark:text-blue-300">
            {formatBDT(weightedForecastValue)}
          </div>
        </div>
        <Target className="w-4 h-4 text-[#3B82F6]" />
      </div>
      <div className="bg-white dark:bg-slate-800 border border-[#DCE1EE] dark:border-slate-700 rounded-[6px] px-4 py-2.5 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#667085] dark:text-slate-300">Closed Won Revenue</div>
          <div className="text-sm font-bold text-[#28A76A] dark:text-emerald-300">{formatBDT(wonValue)}</div>
        </div>
        <Trophy className="w-4 h-4 text-[#28A76A]" />
      </div>
      <div className="bg-white dark:bg-slate-800 border border-[#DCE1EE] dark:border-slate-700 rounded-[6px] px-4 py-2.5 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#667085] dark:text-slate-300">
            Avg. Deal Value ({filteredDealsCount})
          </div>
          <div className="text-sm font-bold text-[#18213D] dark:text-slate-100">
            {formatBDT(avgDealSize)}
          </div>
        </div>
        <Sparkles className="w-4 h-4 text-[#E3A02B]" />
      </div>
    </div>
  );
};
