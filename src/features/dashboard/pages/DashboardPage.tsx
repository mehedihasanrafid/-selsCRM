import { apiRequest } from '../../../services/api/apiClient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Briefcase,
  Trophy,
  Clock,
  Calendar,
  Plus,
  Phone,
  FileText,
  Video,
  GitCommit,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, LeadStatusBadge } from '../../../shared/ui';
import { FunnelChartSVG, LeadSourceDonutSVG } from '../../../shared/charts';
import { formatBDT, formatDate } from '../../../shared/utils/formatters';
import { formatDateKey, formatTaskDue } from '../../../shared/utils/dates';
import { buildDashboard, dashboardRange, type DashboardPeriod } from '../model/dashboardMetrics';
import { selectAllowedOwnerIds } from '../../../state/crm/selectors/visibilitySelectors';

export const DashboardPage: React.FC = () => {
  const {
    mode,
    currentUser,
    now, users, teams, pipelines, scopeMode,
    visibleLeads,
    visibleDeals,
    visibleTasks,
    visibleActivities,
    toggleTaskComplete,
    auditLogs,
    trashItems,
  } = useCRM();

  const [dateRange, setDateRange] = useState<DashboardPeriod>('month');
  const [funnelMode, setFunnelMode] = useState<'baseline' | 'live_seed'>(mode === 'api' ? 'live_seed' : 'baseline');
  const navigate = useNavigate();

  const isExecutive = currentUser.role === 'executive';
  const isAdmin = currentUser.role === 'admin';
  // Live counts computed directly from seeded deals in CRMContext
  const liveStage1 = visibleDeals.filter((d) => ['stage-new', 'stg-c1', 'stg-a1'].includes(d.stageId));
  const liveStage2 = visibleDeals.filter((d) => ['stage-contacted', 'stg-c2', 'stg-a2'].includes(d.stageId));
  const liveStage3 = visibleDeals.filter((d) => ['stage-proposal', 'stg-c3', 'stg-a3'].includes(d.stageId));
  const liveStage4 = visibleDeals.filter((d) => ['stage-negotiation', 'stg-c4'].includes(d.stageId));
  const liveOpenDeals = [...liveStage1, ...liveStage2, ...liveStage3, ...liveStage4];
  const liveOpenValue = liveOpenDeals.reduce((s, d) => s + d.value, 0);

  const scopeCaption = scopeMode === 'all' || isAdmin ? 'All records' : isExecutive ? 'My records' : 'Team records';
  const localData = useMemo(() => buildDashboard({
    leads: visibleLeads, deals: visibleDeals, tasks: visibleTasks, activities: visibleActivities,
    users, teams, pipelines, ownerIds: selectAllowedOwnerIds({ scopeMode, currentUser, users, teams }), period: dateRange, now,
  }), [visibleLeads, visibleDeals, visibleTasks, visibleActivities, users, teams, pipelines, scopeMode, currentUser, dateRange, now]);
  const [serverData, setServerData] = useState<any>(null);
  const [reportError, setReportError] = useState('');
  useEffect(() => {
    if (mode !== 'api') return;
    const controller = new AbortController();setReportError('');setServerData(null);
    apiRequest(`/dashboard?period=${dateRange}`, {signal:controller.signal}).then(response=>setServerData(response.data)).catch(error=>{if(!controller.signal.aborted)setReportError(error.message);});
    return ()=>controller.abort();
  }, [mode,dateRange,visibleDeals,visibleTasks,visibleLeads]);
  const data: ReturnType<typeof buildDashboard> | null = mode === 'api' ? serverData : localData;
  if (!data) return <Card><p role="status">{reportError || 'Loading dashboard…'}</p></Card>;
  const kpis = { newLeads: data.newLeads, newLeadsGrowth: data.leadGrowth.label, newLeadsPrev: `${data.previousLeads} in the previous period`,
    openDeals: data.openDeals, openDealsValue: data.openValue, wonMonth: data.wonCount, wonMonthGrowth: data.wonGrowth.label,
    wonValue: data.wonValue, overdueTasks: data.overdueTasks, overduePrev: 'Current snapshot', targetTotal: data.targetTotal, targetAchieved: data.currentMonthRevenue };
  const targetPercent = data.targetPercent || 0;
  const funnelBaseline = isExecutive
    ? {
        openDeals: visibleDeals.filter((d) => !['stage-won', 'stage-lost'].includes(d.stageId)).length || 8,
        openDealsValue: 2850000,
      }
    : { openDeals: 37, openDealsValue: 12450000 };

  const funnelStages =
    funnelMode === 'live_seed' && mode === 'api' ? (serverData?.funnelStages || []) : funnelMode === 'live_seed'
      ? [
          {
            name: 'New',
            count: liveStage1.length,
            value: liveStage1.reduce((s, d) => s + d.value, 0),
            color: '#6558DC',
          },
          {
            name: 'Contacted',
            count: liveStage2.length,
            value: liveStage2.reduce((s, d) => s + d.value, 0),
            color: '#3B82F6',
          },
          {
            name: 'Proposal Sent',
            count: liveStage3.length,
            value: liveStage3.reduce((s, d) => s + d.value, 0),
            color: '#0EA5E9',
          },
          {
            name: 'Negotiation',
            count: liveStage4.length,
            value: liveStage4.reduce((s, d) => s + d.value, 0),
            color: '#14B8A6',
          },
        ]
      : isExecutive
      ? [
          { name: 'New', count: 3, value: 900000, color: '#6558DC' },
          { name: 'Contacted', count: 2, value: 600000, color: '#3B82F6' },
          { name: 'Proposal Sent', count: 2, value: 800000, color: '#0EA5E9' },
          { name: 'Negotiation', count: 1, value: 550000, color: '#14B8A6' },
        ]
      : [
          { name: 'New', count: 14, value: 3800000, color: '#6558DC' },
          { name: 'Contacted', count: 10, value: 2500000, color: '#3B82F6' },
          { name: 'Proposal Sent', count: 6, value: 2800000, color: '#0EA5E9' },
          { name: 'Negotiation', count: 5, value: 3350000, color: '#14B8A6' },
        ];

  const sourceSegments = data.sourceSegments;

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Top Header & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              {isAdmin
                ? 'Enterprise Admin Dashboard'
                : isExecutive
                ? 'Executive Sales Dashboard'
                : 'Sales Manager Dashboard'}
            </h1>
            <Badge variant="primary" size="sm">
              {scopeCaption}
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            {isExecutive
              ? `Good afternoon, ${currentUser.name.split(' ')[0]} — your owned leads, deals, quota and daily tasks.`
              : 'Team performance, pipeline and key sales activities at a glance.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#DCE1EE] rounded-[5px] text-xs font-medium text-[#18213D] shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#667085]" />
            <select
              value={dateRange}
              aria-label="Dashboard date range"
              onChange={(e) => setDateRange(e.target.value as DashboardPeriod)}
              className="bg-transparent focus:outline-none cursor-pointer font-medium text-[#18213D]"
            >
              {(['month', 'lastMonth', 'quarter'] as const).map((period) => {
                const bounds = dashboardRange(period, now);
                return <option key={period} value={period}>{bounds.label} ({formatDateKey(bounds.start)} – {formatDateKey(bounds.end)})</option>;
              })}
            </select>
          </div>
        </div>
      </div>

      {/* 4 TINTED KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/leads')}
          className="bg-[#EEF6FF] border border-[#D0E4FF] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">New Leads</div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-[#18213D] leading-none">{kpis.newLeads}</span>
              <span className="text-[11px] font-bold text-[#667085] bg-white/70 px-1.5 py-0.5 rounded">
                {data.leadGrowth.direction > 0 ? '↑ ' : data.leadGrowth.direction < 0 ? '↓ ' : ''}{kpis.newLeadsGrowth}
              </span>
            </div>
            <div className="text-[11px] text-[#667085] mt-1">{kpis.newLeadsPrev}</div>
          </div>
        </div>

        <div
          onClick={() => navigate('/deals')}
          className="bg-[#F3F1FF] border border-[#DED9FF] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#E0E7FF] text-[#6558DC] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">Open Deals (current)</div>
            <div className="flex items-baseline gap-3 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-[#18213D] leading-none">
                {kpis.openDeals}
              </span>
              <div>
                <div className="text-[10px] text-[#667085] leading-none">Total Value</div>
                <div className="text-xs font-bold text-[#18213D] mt-0.5">
                  {formatBDT(kpis.openDealsValue)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          onClick={() => navigate('/reports')}
          className="bg-[#ECFDF3] border border-[#C6F6D5] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#D1FAE5] text-[#16A34A] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">{dateRange === 'month' ? 'Won this month' : dateRange === 'lastMonth' ? 'Won last month' : 'Won this quarter'}</div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-[#18213D] leading-none">{kpis.wonMonth}</span>
              <span className="text-[11px] font-bold text-[#667085] bg-white/70 px-1.5 py-0.5 rounded">
                {data.wonGrowth.direction > 0 ? '↑ ' : data.wonGrowth.direction < 0 ? '↓ ' : ''}{kpis.wonMonthGrowth}
              </span>
            </div>
            <div className="text-xs font-bold text-[#18213D] mt-1">{formatBDT(kpis.wonValue)}</div>
          </div>
        </div>

        <div
          onClick={() => navigate('/my-day')}
          className="bg-[#FFF4ED] border border-[#FED7AA] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">Overdue Tasks</div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-[#18213D] leading-none">
                {kpis.overdueTasks}
              </span>

            </div>
            <div className="text-[11px] text-[#667085] mt-1">{kpis.overduePrev}</div>
          </div>
        </div>
      </div>

      {/* ROW 2: FUNNEL, DONUT, TARGET VS ACHIEVED */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h2 className="text-sm font-bold text-[#18213D]">
              Sales Funnel <span className="font-normal text-[#667085]">(Open Deals)</span>
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setFunnelMode((m) => (m === 'baseline' ? 'live_seed' : 'baseline'))
                }
                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F0F2FA] text-[#6558DC] hover:bg-[#E4E8F4] cursor-pointer"
                title="Switch between Design Board baseline numbers and Live Kanban seed counts"
              >
                {funnelMode === 'baseline' ? 'Mode: Design Board' : 'Mode: Live Kanban'}
              </button>
              <button
                onClick={() => navigate('/deals')}
                className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
              >
                View ›
              </button>
            </div>
          </div>
          <FunnelChartSVG
            stages={funnelStages}
            totalCount={funnelMode === 'live_seed' ? (mode === 'api' ? data.openDeals : liveOpenDeals.length) : funnelBaseline.openDeals}
            totalValue={funnelMode === 'live_seed' ? (mode === 'api' ? data.openValue : liveOpenValue) : funnelBaseline.openDealsValue}
            onStageClick={() => navigate('/deals')}
          />
        </Card>

        <Card className="lg:col-span-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#18213D]">Leads by Source</h2>
            <button
              onClick={() => navigate('/reports')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View Details ›
            </button>
          </div>
          <LeadSourceDonutSVG segments={sourceSegments} totalLeads={kpis.newLeads} />
          {!data.newLeads && <p className="text-xs text-[#667085] mt-2">No leads in the selected period.</p>}
        </Card>

        <Card className="lg:col-span-3 flex flex-col space-y-3">
          <h2 className="text-sm font-bold text-[#18213D]">Target vs. Achieved <span className="font-normal text-[#667085]">(This month)</span></h2>
          {data.targetAvailable ? <>
            <p className="text-sm font-bold text-[#18213D]">{formatBDT(kpis.targetAchieved)} <span className="text-[#667085] font-normal">/ {formatBDT(kpis.targetTotal)}</span></p>
            <div className="w-full bg-[#E9ECF6] rounded-full h-3.5 overflow-hidden"><div className="bg-[#6558DC] h-full rounded-full transition-all" style={{ width: `${Math.min(targetPercent, 100)}%` }} /></div>
            <p className="text-xs text-[#667085]">{data.targetPercent === null ? 'No target set' : `${data.targetPercent}% of target achieved`}</p>
            <div className="pt-3 border-t border-[#DCE1EE] flex justify-between gap-2 text-xs text-[#667085]"><span>Remaining to target</span><strong className="text-[#18213D]">{formatBDT(Math.max(0, kpis.targetTotal - kpis.targetAchieved))}</strong></div>
          </> : <p className="text-sm text-[#667085]">Historical targets are unavailable. Select This month to view the current target.</p>}
        </Card>
      </div>

      {(data.missingWonDates > 0 || data.unknownStages > 0) && <p className="text-xs text-[#667085]">{data.missingWonDates > 0 && `${data.missingWonDates} won deal(s) have no recorded closing date and are excluded from period totals. `}{data.unknownStages > 0 && `${data.unknownStages} deal(s) have an unrecognized stage and are excluded from pipeline totals.`}</p>}

      {/* ROW 3: TEAM PERFORMANCE TABLE & TODAY'S TASKS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 overflow-hidden" noPadding>
          <div className="px-4 py-3.5 border-b border-[#DCE1EE] flex justify-between gap-2"><h2 className="text-sm font-bold text-[#18213D]">Visible Team Performance</h2><button onClick={() => navigate('/reports')} className="text-xs text-[#6558DC] font-semibold">View reports ›</button></div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085]"><tr><th className="p-3">Team</th><th className="p-3">Users</th><th className="p-3">New leads</th><th className="p-3">Won deals</th><th className="p-3 text-right">Won value</th><th className="p-3 text-right">Monthly target</th></tr></thead>
            <tbody className="divide-y divide-[#DCE1EE]">{data.teamRows.map((team) => <tr key={team.id}><td className="p-3 font-semibold text-[#18213D]">{team.name}</td><td className="p-3">{team.members}</td><td className="p-3">{team.newLeads}</td><td className="p-3">{team.wins}</td><td className="p-3 text-right font-semibold">{formatBDT(team.value)}</td><td className="p-3 text-right text-[#667085]">{data.targetAvailable ? formatBDT(team.target) : 'Unavailable'}</td></tr>)}
            {!data.teamRows.length && <tr><td colSpan={6} className="p-6 text-center text-[#667085]">No sales users in this view.</td></tr>}</tbody>
          </table></div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col" noPadding>
          <div className="px-4 py-3.5 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">
              Today's Tasks ({data.todayTasks.length})
            </h2>
            <button
              onClick={() => navigate('/my-day')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="divide-y divide-[#DCE1EE]">
            {!data.todayTasks.length && <p className="p-6 text-sm text-center text-[#667085]">No tasks due today.</p>}
            {data.todayTasks.slice(0, 5).map((t) => (
              <div
                key={t.id}
                className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F6F7FC] text-xs"
              >
                <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={t.status === 'completed'}
                    onChange={async () => await toggleTaskComplete(t.id)}
                    className="rounded text-[#6558DC] focus:ring-[#6558DC] cursor-pointer"
                  />
                  <span
                    className={`font-medium truncate ${
                      t.status === 'completed' ? 'line-through text-[#667085]' : 'text-[#18213D]'
                    }`}
                  >
                    {t.title}
                  </span>
                  {t.status === 'overdue' && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#FEE2E2] text-[#DB5867] rounded shrink-0">
                      Overdue
                    </span>
                  )}
                </label>
                <span className="text-[11px] text-[#667085] shrink-0">{formatTaskDue(t, now)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ROW 4: RECENT LEADS & RECENT ACTIVITIES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 overflow-hidden" noPadding>
          <div className="px-4 py-3 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">Recent Leads</h2>
            <Button
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => navigate('/leads')}
            >
              Add Lead
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Name</th>
                  <th className="py-2.5 px-3 font-semibold">Company</th>
                  <th className="py-2.5 px-2 font-semibold">Phone</th>
                  <th className="py-2.5 px-2 font-semibold">Source</th>
                  <th className="py-2.5 px-2 font-semibold">Status</th>
                  <th className="py-2.5 px-2 font-semibold">Owner</th>
                  <th className="py-2.5 px-3 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {!data.recentLeads.length && <tr><td colSpan={7} className="p-6 text-center text-[#667085]">No leads in the selected period.</td></tr>}
                {data.recentLeads.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => navigate(`/leads/${l.id}`)}
                    className="hover:bg-[#F6F7FC] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-semibold text-[#18213D]">{l.name}</td>
                    <td className="py-2.5 px-3 text-[#667085]">{l.company}</td>
                    <td className="py-2.5 px-2 font-mono text-[11px] text-[#18213D]">{l.phone}</td>
                    <td className="py-2.5 px-2 text-[#667085]">{l.source}</td>
                    <td className="py-2.5 px-2">
                      <LeadStatusBadge status={l.status} />
                    </td>
                    <td className="py-2.5 px-2 text-[#18213D]">{l.ownerName.split(' ')[0]}</td>
                    <td className="py-2.5 px-3 text-[11px] text-[#667085]">
                      {formatDate(l.created)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-2.5 border-t border-[#DCE1EE] flex justify-between gap-2 text-[11px] text-[#667085]"><span>Showing {data.newLeads ? 1 : 0}–{data.recentLeads.length} of {data.newLeads} leads in this period</span><button onClick={() => navigate('/leads')} className="text-[#6558DC] font-semibold">View all leads →</button></div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col" noPadding>
          <div className="px-4 py-3 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">Recent Activities</h2>
            <button
              onClick={() => navigate('/activities')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="p-4 space-y-3.5 flex-1">
            {!data.recentActivities.length && <p className="text-sm text-[#667085]">No dated activities in this period.</p>}
            {data.recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-3 text-xs">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    act.type === 'call'
                      ? 'bg-[#DCFCE7] text-[#16A34A]'
                      : act.type === 'meeting'
                      ? 'bg-[#EDE9FE] text-[#6558DC]'
                      : act.type === 'stage_change'
                      ? 'bg-[#DBEAFE] text-[#2563EB]'
                      : 'bg-[#F0F2FA] text-[#6558DC]'
                  }`}
                >
                  {act.type === 'call' ? (
                    <Phone className="w-3.5 h-3.5" />
                  ) : act.type === 'meeting' ? (
                    <Video className="w-3.5 h-3.5" />
                  ) : act.type === 'stage_change' ? (
                    <GitCommit className="w-3.5 h-3.5" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#18213D] truncate">{act.title}</span>
                    <span className="text-[10px] text-[#667085] shrink-0">
                      {formatDate(act.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#667085] line-clamp-1 mt-0.5">
                    {act.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ADMIN-ONLY SYSTEM GOVERNANCE BAR (D04) */}
      {isAdmin && (
        <Card className="bg-[#172348] text-white border-[#172348]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#6558DC] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Admin System Health & Governance Overview (D04)
                </h3>
                <p className="text-xs text-white/70">
                  {auditLogs.length} audit events recorded · {trashItems.length} soft-deleted
                  records in 30-day recovery window · {pipelines.length} active pipelines
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => navigate('/users')}>
                Manage Users & Teams
              </Button>
              <Button size="sm" variant="secondary" onClick={() => navigate('/audit')}>
                Audit Log ({auditLogs.length})
              </Button>
              <Button size="sm" variant="secondary" onClick={() => navigate('/trash')}>
                Trash ({trashItems.length})
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
