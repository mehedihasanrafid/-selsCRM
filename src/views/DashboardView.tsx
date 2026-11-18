import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Trophy,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Filter,
  Plus,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge } from '../components/common/UIComponents';
import { formatBDT } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

export const DashboardView: React.FC = () => {
  const { currentUser, visibleTasks, toggleTaskComplete } = useCRM();
  const [dateRange, setDateRange] = useState('This Month (Nov 1 — Nov 30, 2026)');
  const navigate = useNavigate();

  // Dynamic values based on role
  const isExecutive = currentUser.role === 'executive';
  const isAdmin = currentUser.role === 'admin';

  const kpis = {
    newLeads: isExecutive ? 42 : isAdmin ? 320 : 248,
    newLeadsGrowth: '+18%',
    openDeals: isExecutive ? 8 : isAdmin ? 45 : 37,
    openDealsValue: isExecutive ? 2800000 : isAdmin ? 16500000 : 12450000,
    wonMonth: isExecutive ? 3 : isAdmin ? 15 : 12,
    wonMonthGrowth: '+53%',
    wonValue: isExecutive ? 1200000 : isAdmin ? 5200000 : 4200000,
    overdueTasks: isExecutive ? 3 : isAdmin ? 22 : 18,
    overdueTasksGrowth: '+50%',
    targetTotal: isExecutive ? 1500000 : isAdmin ? 8000000 : 6000000,
    targetAchieved: isExecutive ? 1200000 : isAdmin ? 5800000 : 4200000,
  };

  const targetPercent = Math.round((kpis.targetAchieved / kpis.targetTotal) * 100);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            {isAdmin ? 'Enterprise Sales Overview' : isExecutive ? 'My Sales Overview' : 'Sales Overview'}
          </h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            {isAdmin
              ? 'Company-wide pipeline, team targets, and performance metrics.'
              : isExecutive
              ? 'Your assigned leads, personal deals, and today\'s schedule.'
              : 'Team performance, pipeline and key sales activities at a glance.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#DCE1EE] rounded-[5px] text-xs font-medium text-[#18213D] shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6558DC]" />
            <span>{dateRange}</span>
          </div>
          <Button
            size="sm"
            variant="primary"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => navigate('/leads')}
          >
            Add Lead
          </Button>
        </div>
      </div>

      {/* KPI METRICS (4 CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: New Leads */}
        <Card className="hover:border-[#6558DC]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">New Leads</span>
            <div className="w-8 h-8 rounded-full bg-[#6558DC]/10 flex items-center justify-center text-[#6558DC]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold text-[#18213D]">{kpis.newLeads}</span>
            <span className="inline-flex items-center text-xs font-semibold text-[#28A76A] bg-[#28A76A]/10 px-1.5 py-0.5 rounded">
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
              {kpis.newLeadsGrowth}
            </span>
          </div>
          <p className="text-[11px] text-[#667085] mt-1">vs. 210 last month</p>
        </Card>

        {/* Card 2: Open Deals */}
        <Card className="hover:border-[#6558DC]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Open Deals</span>
            <div className="w-8 h-8 rounded-full bg-[#3B82F6]/10 flex items-center justify-center text-[#3B82F6]">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold text-[#18213D]">{kpis.openDeals}</span>
            <span className="text-xs font-semibold text-[#667085]">Deals</span>
          </div>
          <p className="text-xs font-bold text-[#18213D] mt-1">{formatBDT(kpis.openDealsValue)}</p>
        </Card>

        {/* Card 3: Won This Month */}
        <Card className="hover:border-[#6558DC]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Won This Month</span>
            <div className="w-8 h-8 rounded-full bg-[#28A76A]/10 flex items-center justify-center text-[#28A76A]">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold text-[#18213D]">{kpis.wonMonth}</span>
            <span className="inline-flex items-center text-xs font-semibold text-[#28A76A] bg-[#28A76A]/10 px-1.5 py-0.5 rounded">
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
              {kpis.wonMonthGrowth}
            </span>
          </div>
          <p className="text-xs font-bold text-[#28A76A] mt-1">{formatBDT(kpis.wonValue)}</p>
        </Card>

        {/* Card 4: Overdue Tasks */}
        <Card className="hover:border-[#6558DC]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Overdue Tasks</span>
            <div className="w-8 h-8 rounded-full bg-[#DB5867]/10 flex items-center justify-center text-[#DB5867]">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold text-[#DB5867]">{kpis.overdueTasks}</span>
            <span className="inline-flex items-center text-xs font-semibold text-[#DB5867] bg-[#DB5867]/10 px-1.5 py-0.5 rounded">
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
              {kpis.overdueTasksGrowth}
            </span>
          </div>
          <p className="text-[11px] text-[#667085] mt-1">vs. 12 last month</p>
        </Card>
      </div>

      {/* CHARTS / VISUALIZATIONS ROW (3 Panels) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Panel 1: Sales Pipeline (Open Deals) */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#18213D]">Sales Pipeline (Open Deals)</h2>
              <button
                onClick={() => navigate('/deals')}
                className="text-xs text-[#6558DC] font-medium hover:underline"
              >
                View Kanban →
              </button>
            </div>

            {/* Funnel Stages */}
            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-xs font-medium text-[#18213D] mb-1">
                  <span>New</span>
                  <span className="font-semibold">14 deals · ৳ 38,00,000</span>
                </div>
                <div className="w-full bg-[#F0F2FA] rounded-full h-3 overflow-hidden">
                  <div className="bg-[#6558DC] h-3 rounded-full" style={{ width: '100%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-[#18213D] mb-1">
                  <span>Contacted</span>
                  <span className="font-semibold">10 deals · ৳ 25,00,000</span>
                </div>
                <div className="w-full bg-[#F0F2FA] rounded-full h-3 overflow-hidden">
                  <div className="bg-[#3B82F6] h-3 rounded-full" style={{ width: '75%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-[#18213D] mb-1">
                  <span>Proposal Sent</span>
                  <span className="font-semibold">6 deals · ৳ 28,00,000</span>
                </div>
                <div className="w-full bg-[#F0F2FA] rounded-full h-3 overflow-hidden">
                  <div className="bg-[#8B5CF6] h-3 rounded-full" style={{ width: '50%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-[#18213D] mb-1">
                  <span>Negotiation</span>
                  <span className="font-semibold">5 deals · ৳ 33,50,000</span>
                </div>
                <div className="w-full bg-[#F0F2FA] rounded-full h-3 overflow-hidden">
                  <div className="bg-[#E3A02B] h-3 rounded-full" style={{ width: '38%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#DCE1EE] flex items-center justify-between text-xs">
            <span className="text-[#667085]">Total Open Value</span>
            <span className="font-bold text-[#18213D]">{formatBDT(kpis.openDealsValue)}</span>
          </div>
        </Card>

        {/* Panel 2: Leads by Source */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#18213D]">Leads by Source</h2>
              <span className="text-xs text-[#667085]">All 248 Leads</span>
            </div>

            {/* Donut Simulation & Legend */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-center p-3">
                <div className="relative w-28 h-28 rounded-full border-8 border-[#6558DC] flex items-center justify-center shadow-inner">
                  <div className="text-center">
                    <span className="text-lg font-bold text-[#18213D]">248</span>
                    <span className="block text-[10px] text-[#667085]">Total Leads</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 self-center text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#6558DC]" />
                    Website
                  </span>
                  <span className="font-semibold text-[#18213D]">28% (69)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
                    Facebook Ads
                  </span>
                  <span className="font-semibold text-[#18213D]">22% (55)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#28A76A]" />
                    Referral
                  </span>
                  <span className="font-semibold text-[#18213D]">16% (40)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#E3A02B]" />
                    Trade Fair
                  </span>
                  <span className="font-semibold text-[#18213D]">12% (30)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#DB5867]" />
                    Cold Call
                  </span>
                  <span className="font-semibold text-[#18213D]">10% (25)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#667085]" />
                    Other
                  </span>
                  <span className="font-semibold text-[#18213D]">12% (29)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DCE1EE] text-[11px] text-[#667085] text-center">
            Website & Facebook Ads represent 50% of incoming acquisition.
          </div>
        </Card>

        {/* Panel 3: Target vs. Achieved */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#18213D]">Target vs. Achieved</h2>
              <Badge variant="primary">This Month</Badge>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <div className="text-[#667085]">Achieved</div>
                  <div className="text-lg font-bold text-[#28A76A]">{formatBDT(kpis.targetAchieved)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[#667085]">Target</div>
                  <div className="text-lg font-bold text-[#18213D]">{formatBDT(kpis.targetTotal)}</div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-[#6558DC]">{targetPercent}% Achieved</span>
                  <span className="text-[#667085]">{100 - targetPercent}% Remaining</span>
                </div>
                <div className="w-full bg-[#F0F2FA] rounded-full h-3.5 overflow-hidden">
                  <div
                    className="bg-[#28A76A] h-3.5 rounded-full transition-all duration-500"
                    style={{ width: `${targetPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-3 border-t border-[#DCE1EE] text-xs text-[#667085] flex items-center justify-between">
            <span>Required Run-rate</span>
            <span className="font-semibold text-[#18213D]">৳ 1,50,000 / day</span>
          </div>
        </Card>
      </div>

      {/* BOTTOM ROW: TEAM PERFORMANCE TABLE & TODAY'S TASKS CHECKLIST */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Team Performance Table (2 Cols on lg) */}
        <Card className="lg:col-span-2 overflow-x-auto" noPadding>
          <div className="p-4 border-b border-[#DCE1EE] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">Team Performance</h2>
            <button
              onClick={() => navigate('/reports')}
              className="text-xs text-[#6558DC] font-medium hover:underline"
            >
              Full Analytics →
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Team</th>
                <th className="py-2.5 px-3 font-semibold text-center">Users</th>
                <th className="py-2.5 px-3 font-semibold text-center">New Leads</th>
                <th className="py-2.5 px-3 font-semibold text-center">Won Deals</th>
                <th className="py-2.5 px-4 font-semibold text-right">Won Value</th>
                <th className="py-2.5 px-4 font-semibold text-right">Achievement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr className="hover:bg-[#F6F7FC]/60 transition-colors">
                <td className="py-3 px-4 font-medium text-[#18213D] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6558DC]" />
                  Team Alpha (Farhad)
                </td>
                <td className="py-3 px-3 text-center text-[#667085]">8</td>
                <td className="py-3 px-3 text-center font-medium">92</td>
                <td className="py-3 px-3 text-center font-medium text-[#28A76A]">5</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 18,00,000</td>
                <td className="py-3 px-4 text-right">
                  <span className="inline-flex items-center font-semibold text-[#28A76A] bg-[#28A76A]/10 px-2 py-0.5 rounded text-[11px]">
                    72%
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-[#F6F7FC]/60 transition-colors">
                <td className="py-3 px-4 font-medium text-[#18213D] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
                  Team Bravo (Karim)
                </td>
                <td className="py-3 px-3 text-center text-[#667085]">9</td>
                <td className="py-3 px-3 text-center font-medium">87</td>
                <td className="py-3 px-3 text-center font-medium text-[#28A76A]">4</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 14,00,000</td>
                <td className="py-3 px-4 text-right">
                  <span className="inline-flex items-center font-semibold text-[#28A76A] bg-[#28A76A]/10 px-2 py-0.5 rounded text-[11px]">
                    70%
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-[#F6F7FC]/60 transition-colors">
                <td className="py-3 px-4 font-medium text-[#18213D] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E3A02B]" />
                  Team Charlie (Nasrin)
                </td>
                <td className="py-3 px-3 text-center text-[#667085]">8</td>
                <td className="py-3 px-3 text-center font-medium">69</td>
                <td className="py-3 px-3 text-center font-medium text-[#28A76A]">3</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 10,00,000</td>
                <td className="py-3 px-4 text-right">
                  <span className="inline-flex items-center font-semibold text-[#E3A02B] bg-[#E3A02B]/10 px-2 py-0.5 rounded text-[11px]">
                    67%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </Card>

        {/* Today's Tasks (1 Col on lg) */}
        <Card className="flex flex-col justify-between" noPadding>
          <div className="p-4 border-b border-[#DCE1EE] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#18213D]">Today's Tasks</h2>
              <Badge variant="primary" size="sm">5</Badge>
            </div>
            <button
              onClick={() => navigate('/my-day')}
              className="text-xs text-[#6558DC] font-medium hover:underline"
            >
              View All →
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1 overflow-y-auto">
            {visibleTasks.map(t => (
              <div
                key={t.id}
                className="flex items-start gap-3 p-2.5 rounded border border-[#DCE1EE] hover:bg-[#F6F7FC] transition-colors"
              >
                <input
                  type="checkbox"
                  checked={t.status === 'completed'}
                  onChange={() => toggleTaskComplete(t.id)}
                  className="mt-0.5 rounded text-[#6558DC] focus:ring-[#6558DC] cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-xs font-semibold truncate ${
                      t.status === 'completed' ? 'line-through text-[#667085]' : 'text-[#18213D]'
                    }`}
                  >
                    {t.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {t.status === 'overdue' && (
                      <span className="text-[10px] font-semibold text-[#DB5867] bg-[#DB5867]/10 px-1.5 py-0.5 rounded">
                        Overdue
                      </span>
                    )}
                    <span className="text-[11px] text-[#667085] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t.dueTime}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-[#DCE1EE] bg-[#F6F7FC]/50 text-center">
            <Button
              size="sm"
              variant="outline"
              className="w-full text-xs"
              onClick={() => navigate('/my-day')}
            >
              Open My Day Agenda
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
