import React from 'react';
import { formatBDT } from '../utils/formatters';

export const StageBarChartSVG: React.FC<{
  bars: { label: string; count: number; value: number; color: string }[];
}> = ({ bars }) => {
  const maxCount = Math.max(...bars.map((b) => b.count), 1);

  return (
    <div className="pt-4 pb-2">
      <div className="grid grid-cols-6 gap-3 items-end h-44 px-2 border-b border-[#DCE1EE]">
        {bars.map((b) => {
          const heightPct = Math.max(Math.round((b.count / maxCount) * 100), 10);
          return (
            <div key={b.label} className="flex flex-col items-center h-full justify-end group">
              <span className="text-[11px] font-bold text-[#18213D] mb-1">{b.count}</span>
              <div
                className="w-full max-w-[42px] rounded-t-[4px] transition-all duration-300 group-hover:opacity-85"
                style={{ height: `${heightPct}%`, backgroundColor: b.color }}
                title={`${b.label}: ${b.count} deals (${formatBDT(b.value)})`}
              />
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-6 gap-2 pt-2 text-center">
        {bars.map((b) => (
          <div key={b.label} className="text-[10px] font-medium text-[#667085] truncate">
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
};
