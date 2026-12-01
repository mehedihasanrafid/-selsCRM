import React from 'react';
import { formatBDT } from '../utils/formatters';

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
  const svgWidth = 260;
  const centerX = svgWidth / 2;
  const maxHalfWidth = 120; // 240px top width
  const minHalfWidth = 56;  // 112px minimum bottom width (true funnel taper while keeping text inside)

  const visibleStages = stages.slice(0, 4);
  const maxCount = Math.max(...visibleStages.map((s) => s.count), 1);

  // Compute each stage's half-width dynamically from data blended with a true funnel taper
  const stageRadii = visibleStages.map((st, idx) => {
    const ratio = st.count / maxCount;
    const stepFactor = 1 - (idx + 1) * 0.22;
    const blended = ratio * 0.35 + stepFactor * 0.65;
    return Math.round(
      minHalfWidth + Math.max(0, Math.min(1, blended)) * (maxHalfWidth - minHalfWidth)
    );
  });

  // Ensure smooth monotonic funnel taper (~16px per side per stage)
  for (let i = 0; i < stageRadii.length; i++) {
    const prevHalf = i === 0 ? maxHalfWidth : stageRadii[i - 1];
    if (stageRadii[i] > prevHalf - 12) {
      stageRadii[i] = Math.max(minHalfWidth, prevHalf - 16);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-full sm:w-3/5 flex justify-center">
        <svg viewBox={`0 0 ${svgWidth} 150`} className="w-full max-w-[265px] h-auto select-none">
          {visibleStages.map((st, idx) => {
            const topHalf = idx === 0 ? maxHalfWidth : stageRadii[idx - 1];
            const bottomHalf = stageRadii[idx];
            const yTop = 4 + idx * 36;
            const yBottom = yTop + 32;
            const textY = yTop + 20;

            const x1 = centerX - topHalf;
            const x2 = centerX + topHalf;
            const x3 = centerX + bottomHalf;
            const x4 = centerX - bottomHalf;
            const points = `${x1},${yTop} ${x2},${yTop} ${x3},${yBottom} ${x4},${yBottom}`;

            return (
              <g
                key={st.name}
                onClick={() => onStageClick?.(st.name)}
                className={onStageClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}
              >
                <title>
                  {st.name}: {st.count} deals {st.value ? `(${formatBDT(st.value)})` : ''}
                </title>
                <polygon
                  points={points}
                  fill={st.color}
                  rx="4"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x={centerX}
                  y={textY}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10.5"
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

      <div className="w-full sm:w-2/5 sm:border-l sm:border-[#DCE1EE] dark:sm:border-slate-700 sm:pl-4 flex sm:flex-col justify-between sm:justify-center gap-3">
        <div>
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-300">Total Open Deals</div>
          <div className="text-xl font-bold text-[#18213D] dark:text-slate-100 leading-tight mt-0.5">{totalCount}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-300">Total Value</div>
          <div className="text-sm font-bold text-[#18213D] dark:text-slate-100 leading-tight mt-0.5">
            {formatBDT(totalValue)}
          </div>
        </div>
      </div>
    </div>
  );
};
