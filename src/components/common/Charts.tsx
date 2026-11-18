import React from 'react';
import { formatBDT } from '../../utils/formatters';

export interface FunnelStageItem {
  name: string;
  count: number;
  value?: number;
  color: string;
}

export const FunnelChartSVG: React.FC<{
  stages: FunnelStageItem[];
  totalCount: number;
  totalValue: number;
  onStageClick?: (stageName: string) => void;
}> = ({ stages, totalCount, totalValue, onStageClick }) => {
  // Trapezoid coordinates for 4 stages in a 240x152 viewBox
  const trapezoids = [
    { points: '8,4 232,4 208,36 32,36', textY: 24 },
    { points: '34,40 206,40 184,72 56,72', textY: 60 },
    { points: '58,76 182,76 162,108 78,108', textY: 96 },
    { points: '80,112 160,112 146,144 94,144', textY: 132 },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-full sm:w-3/5 flex justify-center">
        <svg viewBox="0 0 240 150" className="w-full max-w-[250px] h-auto select-none">
          {stages.slice(0, 4).map((st, idx) => {
            const trap = trapezoids[idx];
            return (
              <g
                key={st.name}
                onClick={() => onStageClick?.(st.name)}
                className={onStageClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}
              >
                <polygon
                  points={trap.points}
                  fill={st.color}
                  rx="4"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x="120"
                  y={trap.textY}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {st.name} ({st.count})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="w-full sm:w-2/5 sm:border-l sm:border-[#DCE1EE] sm:pl-4 flex sm:flex-col justify-between sm:justify-center gap-3">
        <div>
          <div className="text-[11px] font-medium text-[#667085]">Total Open Deals</div>
          <div className="text-xl font-bold text-[#18213D] leading-tight mt-0.5">{totalCount}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#667085]">Total Value</div>
          <div className="text-sm font-bold text-[#18213D] leading-tight mt-0.5">
            {formatBDT(totalValue)}
          </div>
        </div>
      </div>
    </div>
  );
};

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
          <span className="text-xl font-bold text-[#18213D] leading-none">{totalLeads}</span>
          <span className="text-[10px] font-medium text-[#667085] mt-0.5">Leads</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full space-y-1.5 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[#18213D] truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-semibold text-[#18213D] shrink-0 text-[11px]">
              {seg.percent}% <span className="text-[#667085] font-normal">({seg.count})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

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
