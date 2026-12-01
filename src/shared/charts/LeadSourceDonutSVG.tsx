import React from 'react';

export interface DonutSegmentItem {
  label: string;
  count: number;
  percent: number;
  color: string;
}

export const LeadSourceDonutSVG: React.FC<{
  segments: DonutSegmentItem[];
  totalLeads: number;
}> = ({ segments, totalLeads }) => {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      {/* Multi-segment SVG Donut */}
      <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke="#F0F2FA"
            strokeWidth="16"
          />
          {segments.map((seg) => {
            const strokeDasharray = `${(seg.percent / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -((cumulativePercent / 100) * circumference);
            cumulativePercent += seg.percent;
            return (
              <circle
                key={seg.label}
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-xl font-bold text-[#18213D] dark:text-slate-100 leading-none">{totalLeads}</span>
          <span className="text-[10px] font-medium text-[#667085] dark:text-slate-300 mt-0.5">Leads</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full space-y-1.5 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[#18213D] dark:text-slate-100 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-semibold text-[#18213D] dark:text-slate-100 shrink-0 text-[11px]">
              {Math.round(seg.percent)}% <span className="text-[#667085] dark:text-slate-300 font-normal">({seg.count})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
