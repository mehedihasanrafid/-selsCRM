import React, { useState } from 'react';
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
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, LeadStatusBadge } from '../components/common/UIComponents';
import { FunnelChartSVG, LeadSourceDonutSVG } from '../components/common/Charts';
import { formatBDT, formatDate } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    visibleLeads,
    visibleDeals,
    visibleTasks,
    visibleActivities,
    toggleTaskComplete,
    auditLogs,
    trashItems,
  } = useCRM();

  const [dateRange, setDateRange] = useState('This Month (Nov 1 – Nov 30, 2026)');
  const navigate = useNavigate();

  const isExecutive = currentUser.role === 'executive';
  const isAdmin = currentUser.role === 'admin';

  // Role-adapted KPI figures (matching 01-desktop-manager-dashboard.png for Manager)
  const kpis = isExecutive
    ? {
        newLeads: 42,
        newLeadsGrowth: '+15%',
        newLeadsPrev: 'vs. 36 last month',
        openDeals: visibleDeals.filter((d) => !['stage-won', 'stage-lost'].includes(d.stageId)).length || 8,
        openDealsValue: 2850000,
        wonMonth: 3,
        wonMonthGrowth: '+25%',
        wonValue: 1200000,
        overdueTasks: visibleTasks.filter((t) => t.status === 'overdue').length || 2,
        overdueTasksGrowth: '-20%',
        overduePrev: 'vs. 4 last month',
        targetTotal: currentUser.targetThisMonth || 1500000,
        targetAchieved: 1200000,
      }
    : {
        newLeads: 248,
        newLeadsGrowth: '+18%',
        newLeadsPrev: 'vs. 210 last month',
        openDeals: 37,
        openDealsValue: 12450000,
        wonMonth: 12,
        wonMonthGrowth: '+33%',
        wonValue: 4200000,
        overdueTasks: 18,
        overdueTasksGrowth: '+50%',
        overduePrev: 'vs. 12 last month',
        targetTotal: 6000000,
        targetAchieved: 4200000,
      };

  const targetPercent = Math.round((kpis.targetAchieved / kpis.targetTotal) * 100);

  const funnelStages = isExecutive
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

  const sourceSegments = isExecutive
    ? [
        { label: 'Website', count: 12, percent: 29, color: '#6558DC' },
        { label: 'Facebook Ads', count: 10, percent: 24, color: '#3B82F6' },
        { label: 'Referral', count: 8, percent: 19, color: '#14B8A6' },
        { label: 'Trade Fair', count: 5, percent: 12, color: '#28A76A' },
        { label: 'Cold Call', count: 4, percent: 9, color: '#E3A02B' },
        { label: 'Other', count: 3, percent: 7, color: '#CBD5E1' },
      ]
    : [
        { label: 'Website', count: 69, percent: 28, color: '#6558DC' },
        { label: 'Facebook Ads', count: 55, percent: 22, color: '#3B82F6' },
        { label: 'Referral', count: 40, percent: 16, color: '#14B8A6' },
        { label: 'Trade Fair', count: 30, percent: 12, color: '#28A76A' },
        { label: 'Cold Call', count: 25, percent: 10, color: '#E3A02B' },
        { label: 'Other', count: 29, percent: 12, color: '#CBD5E1' },
      ];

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
              {isAdmin ? 'D04 · All Teams' : isExecutive ? 'D02 · Personal Scope' : 'D03 · Team Scope'}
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
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-medium text-[#18213D]"
            >
              <option value="This Month (Nov 1 – Nov 30, 2026)">
                This Month (Nov 1 – Nov 30, 2026)
              </option>
              <option value="Last Month (Oct 1 – Oct 31, 2026)">
                Last Month (Oct 1 – Oct 31, 2026)
              </option>
              <option value="This Quarter (Q4 2026)">This Quarter (Q4 2026)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4 TINTED KPI CARDS (Matching 01-desktop-manager-dashboard.png) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: New Leads */}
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
              <span className="text-[11px] font-bold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded">
                ▲ {kpis.newLeadsGrowth}
              </span>
            </div>
            <div className="text-[11px] text-[#667085] mt-1">{kpis.newLeadsPrev}</div>
          </div>
        </div>

        {/* KPI 2: Open Deals */}
        <div
          onClick={() => navigate('/deals')}
          className="bg-[#F3F1FF] border border-[#DED9FF] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#E0E7FF] text-[#6558DC] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">Open Deals</div>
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

        {/* KPI 3: Won This Month */}
        <div
          onClick={() => navigate('/reports')}
          className="bg-[#ECFDF3] border border-[#C6F6D5] rounded-[6px] p-4 flex items-start gap-3.5 cursor-pointer hover:shadow-sm transition-all"
        >
          <div className="w-10 h-10 rounded-[6px] bg-[#D1FAE5] text-[#16A34A] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#18213D]">Won This Month</div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-2xl font-bold text-[#18213D] leading-none">{kpis.wonMonth}</span>
              <span className="text-[11px] font-bold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded">
                ▲ {kpis.wonMonthGrowth}
              </span>
            </div>
            <div className="text-xs font-bold text-[#18213D] mt-1">{formatBDT(kpis.wonValue)}</div>
          </div>
        </div>

        {/* KPI 4: Overdue Tasks */}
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
              <span className="text-[11px] font-bold text-[#DC2626] bg-[#FEE2E2] px-1.5 py-0.5 rounded">
                ▲ {kpis.overdueTasksGrowth}
              </span>
            </div>
            <div className="text-[11px] text-[#667085] mt-1">{kpis.overduePrev}</div>
          </div>
        </div>
      </div>

      {/* ROW 2: FUNNEL, DONUT, TARGET VS ACHIEVED */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Panel 1: Sales Funnel (Open Deals) - 5 cols */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#18213D]">
              Sales Funnel <span className="font-normal text-[#667085]">(Open Deals)</span>
            </h2>
            <button
              onClick={() => navigate('/deals')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View Details ›
            </button>
          </div>
          <FunnelChartSVG
            stages={funnelStages}
            totalCount={kpis.openDeals}
            totalValue={kpis.openDealsValue}
            onStageClick={() => navigate('/deals')}
          />
        </Card>

        {/* Panel 2: Leads by Source Donut - 4 cols */}
        <Card className="lg:col-span-4 flex flex-col justify-between">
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
        </Card>

        {/* Panel 3: Target vs. Achieved (This Month) - 3 cols */}
        <Card className="lg:col-span-3 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#18213D]">
              Target vs. Achieved <span className="font-normal text-[#667085]">(This Month)</span>
            </h2>

            <div className="flex items-center gap-4 text-[11px] text-[#667085] mt-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#6558DC]" />
                Achieved
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#DCE1EE]" />
                Target
              </span>
            </div>

            <div className="mt-4 text-right">
              <span className="text-xs font-bold text-[#18213D]">
                {formatBDT(kpis.targetAchieved)}{' '}
                <span className="text-[#667085] font-normal">/ {formatBDT(kpis.targetTotal)}</span>
              </span>
            </div>

            <div className="w-full bg-[#E9ECF6] rounded-full h-3.5 mt-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#6558DC] to-[#4F46E5] h-3.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(targetPercent, 100)}%` }}
              />
            </div>

            <p className="text-xs text-[#667085] mt-2.5 font-medium">
              {targetPercent}% of target achieved
            </p>
          </div>

          <div className="pt-3 border-t border-[#DCE1EE] flex items-center justify-between text-[11px] text-[#667085]">
            <span>Remaining to Quota</span>
            <span className="font-bold text-[#18213D]">
              {formatBDT(Math.max(0, kpis.targetTotal - kpis.targetAchieved))}
            </span>
          </div>
        </Card>
      </div>

      {/* ROW 3: TEAM PERFORMANCE TABLE & TODAY'S TASKS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Team Performance (Manager/Admin) or Personal Scorecard (Executive) - 7 cols */}
        <Card className="lg:col-span-7 overflow-hidden" noPadding>
          <div className="px-4 py-3.5 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">
              {isExecutive ? 'My Monthly Performance Breakdown' : 'Team Performance'}
            </h2>
            <button
              onClick={() => navigate('/reports')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View Details ›
            </button>
          </div>

          <div className="overflow-x-auto">
            {isExecutive ? (
              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
                  <div className="text-[#667085]">Assigned Leads</div>
                  <div className="text-lg font-bold text-[#18213D] mt-0.5">
                    {visibleLeads.length}
                  </div>
                </div>
                <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
                  <div className="text-[#667085]">Qualified Rate</div>
                  <div className="text-lg font-bold text-[#28A76A] mt-0.5">67%</div>
                </div>
                <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
                  <div className="text-[#667085]">Active Pipeline</div>
                  <div className="text-lg font-bold text-[#6558DC] mt-0.5">
                    {formatBDT(
                      visibleDeals.reduce((sum, d) => sum + d.value, 0)
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-[5px] bg-[#F6F7FC] border border-[#DCE1EE]">
                  <div className="text-[#667085]">Activities Logged</div>
                  <div className="text-lg font-bold text-[#18213D] mt-0.5">
                    {visibleActivities.length}
                  </div>
                </div>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Team</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Users</th>
                    <th className="py-2.5 px-2 font-semibold text-center">New Leads</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Won Deals</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Won Value</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Target</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Achievement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE1EE]">
                  <tr className="hover:bg-[#F6F7FC]">
                    <td className="py-3 px-4 font-semibold text-[#18213D] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#818CF8]" />
                      Team Alpha
                    </td>
                    <td className="py-3 px-2 text-center text-[#18213D]">8</td>
                    <td className="py-3 px-2 text-center text-[#18213D]">92</td>
                    <td className="py-3 px-2 text-center font-semibold text-[#18213D]">5</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#18213D]">
                      ৳ 18,00,000
                    </td>
                    <td className="py-3 px-3 text-right text-[#667085]">৳ 25,00,000</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-[#E9ECF6] h-2 rounded-full overflow-hidden">
                          <div className="bg-[#28A76A] h-2 rounded-full" style={{ width: '72%' }} />
                        </div>
                        <span className="font-semibold text-[#18213D] w-8 text-right">72%</span>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#F6F7FC]">
                    <td className="py-3 px-4 font-semibold text-[#18213D] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#3B82F6]" />
                      Team Bravo
                    </td>
                    <td className="py-3 px-2 text-center text-[#18213D]">9</td>
                    <td className="py-3 px-2 text-center text-[#18213D]">87</td>
                    <td className="py-3 px-2 text-center font-semibold text-[#18213D]">4</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#18213D]">
                      ৳ 14,00,000
                    </td>
                    <td className="py-3 px-3 text-right text-[#667085]">৳ 20,00,000</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-[#E9ECF6] h-2 rounded-full overflow-hidden">
                          <div className="bg-[#28A76A] h-2 rounded-full" style={{ width: '70%' }} />
                        </div>
                        <span className="font-semibold text-[#18213D] w-8 text-right">70%</span>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#F6F7FC]">
                    <td className="py-3 px-4 font-semibold text-[#18213D] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#14B8A6]" />
                      Team Charlie
                    </td>
                    <td className="py-3 px-2 text-center text-[#18213D]">8</td>
                    <td className="py-3 px-2 text-center text-[#18213D]">69</td>
                    <td className="py-3 px-2 text-center font-semibold text-[#18213D]">3</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#18213D]">
                      ৳ 10,00,000
                    </td>
                    <td className="py-3 px-3 text-right text-[#667085]">৳ 15,00,000</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-[#E9ECF6] h-2 rounded-full overflow-hidden">
                          <div className="bg-[#28A76A] h-2 rounded-full" style={{ width: '67%' }} />
                        </div>
                        <span className="font-semibold text-[#18213D] w-8 text-right">67%</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </Card>

        {/* Right: Today's Tasks (5) - 5 cols */}
        <Card className="lg:col-span-5 flex flex-col justify-between" noPadding>
          <div className="px-4 py-3.5 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">
              Today's Tasks ({visibleTasks.length})
            </h2>
            <button
              onClick={() => navigate('/my-day')}
              className="text-xs text-[#6558DC] font-semibold hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="divide-y divide-[#DCE1EE]">
            {visibleTasks.slice(0, 5).map((t) => (
              <div
                key={t.id}
                className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F6F7FC] text-xs"
              >
                <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={t.status === 'completed'}
                    onChange={() => toggleTaskComplete(t.id)}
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
                <span className="text-[11px] text-[#667085] shrink-0">{t.dueTime}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ROW 4: RECENT LEADS & RECENT ACTIVITIES (From 01-desktop-manager-dashboard.png) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Leads Table - 7 cols */}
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
                {visibleLeads.slice(0, 5).map((l) => (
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

          <div className="px-4 py-2.5 border-t border-[#DCE1EE] flex items-center justify-between text-[11px] text-[#667085]">
            <span>Showing 1–{Math.min(5, visibleLeads.length)} of {kpis.newLeads} leads</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate('/leads')}
                className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button className="px-2 py-0.5 bg-[#6558DC] text-white rounded font-semibold">
                1
              </button>
              <button
                onClick={() => navigate('/leads')}
                className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]"
              >
                2
              </button>
              <button
                onClick={() => navigate('/leads')}
                className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]"
              >
                3
              </button>
              <span className="px-1">...</span>
              <button
                onClick={() => navigate('/leads')}
                className="px-2 py-0.5 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]"
              >
                50
              </button>
              <button
                onClick={() => navigate('/leads')}
                className="p-1 border border-[#DCE1EE] rounded hover:bg-[#F6F7FC]"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </Card>

        {/* Recent Activities Feed - 5 cols */}
        <Card className="lg:col-span-5 flex flex-col justify-between" noPadding>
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
            {visibleActivities.slice(0, 4).map((act) => (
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
                      {act.timestamp.replace(', 2026', '')}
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
                  records in 30-day recovery window · 2 active pipelines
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
