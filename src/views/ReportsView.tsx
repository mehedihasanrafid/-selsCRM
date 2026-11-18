import React, { useState } from 'react';
import {
  Download,
  Calendar,
  Target,
  Edit,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import {
  FunnelChartSVG,
  LeadSourceDonutSVG,
  StageBarChartSVG,
} from '../components/common/Charts';
import { formatBDT, exportToCSV } from '../utils/formatters';

export const ReportsView: React.FC = () => {
  const { currentUser, users, teams, updateUser, updateTeam, visibleDeals } = useCRM();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'funnel' | 'sources' | 'performance' | 'targets' | 'loss' | 'forecast'
  >('overview');
  const [dateRange, setDateRange] = useState('This Month (Nov 2026)');
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [selectedUserIdForTarget, setSelectedUserIdForTarget] = useState(users[0]?.id || 'u-1');
  const [newTargetAmount, setNewTargetAmount] = useState(2500000);

  const stageBars = [
    { label: 'New', count: 14, value: 3800000, color: '#6558DC' },
    { label: 'Contacted', count: 10, value: 2500000, color: '#3B82F6' },
    { label: 'Proposal', count: 6, value: 2800000, color: '#0EA5E9' },
    { label: 'Negotiation', count: 5, value: 3350000, color: '#14B8A6' },
    { label: 'Won', count: 12, value: 4200000, color: '#28A76A' },
    { label: 'Lost', count: 4, value: 1100000, color: '#DB5867' },
  ];

  const sourceSegments = [
    { label: 'Website', count: 69, percent: 28, color: '#6558DC' },
    { label: 'Facebook Ads', count: 55, percent: 22, color: '#3B82F6' },
    { label: 'Referral', count: 40, percent: 16, color: '#14B8A6' },
    { label: 'Trade Fair', count: 30, percent: 12, color: '#28A76A' },
    { label: 'Cold Call', count: 25, percent: 10, color: '#E3A02B' },
    { label: 'Other', count: 29, percent: 12, color: '#CBD5E1' },
  ];

  const handleExportCurrentReport = () => {
    if (activeTab === 'funnel' || activeTab === 'overview') {
      exportToCSV('salesdesk_pipeline_funnel_report.csv', stageBars);
    } else if (activeTab === 'sources') {
      exportToCSV('salesdesk_lead_source_report.csv', sourceSegments);
    } else if (activeTab === 'performance' || activeTab === 'targets') {
      exportToCSV(
        'salesdesk_salesperson_performance.csv',
        users.map((u) => ({
          Name: u.name,
          Role: u.role,
          Team: u.teamName,
          Target_BDT: u.targetThisMonth,
        }))
      );
    } else if (activeTab === 'loss') {
      exportToCSV('salesdesk_lost_deal_analysis.csv', [
        { Reason: 'Price', Count: 2, Value_BDT: 600000 },
        { Reason: 'Competitor', Count: 1, Value_BDT: 500000 },
        { Reason: 'No Budget', Count: 1, Value_BDT: 300000 },
      ]);
    } else {
      exportToCSV('salesdesk_sales_forecast.csv', [
        { Period: 'This Month (Nov 2026)', Deals: 5, Forecast_BDT: 4850000 },
        { Period: 'Next Month (Dec 2026)', Deals: 4, Forecast_BDT: 3800000 },
      ]);
    }
  };

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser(selectedUserIdForTarget, { targetThisMonth: Number(newTargetAmount) });
    setIsTargetModalOpen(false);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Reports & Analytics
            </h1>
            <Badge variant="primary" size="sm">
              D26–D32 · Role-Scoped
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Pipeline funnel, source attribution, salesperson scorecards, targets, loss analysis, and
            forecasting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-[#DCE1EE] rounded-[5px] px-3 py-1.5 text-xs font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#6558DC]" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-semibold text-[#18213D]"
            >
              <option>This Month (Nov 2026)</option>
              <option>Last Month (Oct 2026)</option>
              <option>Q4 2026</option>
            </select>
          </div>
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCurrentReport}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* 7 Report Navigation Tabs (Matching Screen 5 in 04-component-and-screen-overview.png) */}
      <div className="flex items-center gap-1.5 border-b border-[#DCE1EE] pb-2 text-xs overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview (D26)' },
          { id: 'funnel', label: 'Pipeline Funnel (D27)' },
          { id: 'sources', label: 'Lead Source (D28)' },
          { id: 'performance', label: 'Salesperson (D29)' },
          { id: 'targets', label: 'Targets (D30)' },
          { id: 'loss', label: 'Lost Deals (D31)' },
          { id: 'forecast', label: 'Forecast (D32)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors cursor-pointer shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#6558DC] text-white shadow-2xs'
                : 'text-[#667085] hover:bg-white hover:text-[#18213D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* D26: REPORTS OVERVIEW (Matching Screen 5 of 04-component-and-screen-overview.png) */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Total Leads</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">248</span>
                <span className="text-xs font-bold text-[#28A76A]">▲ +18%</span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Deals Won</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">12</span>
                <span className="text-xs font-bold text-[#28A76A]">▲ +33%</span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Win Rate</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">32.4%</span>
                <span className="text-xs font-bold text-[#28A76A]">▲ +5.2%</span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Total Won Value</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl font-bold text-[#18213D]">৳ 42,00,000</span>
                <span className="text-xs font-bold text-[#28A76A]">▲ +27%</span>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h2 className="text-sm font-bold text-[#18213D]">Deals by Stage</h2>
              <StageBarChartSVG bars={stageBars} />
            </Card>

            <Card className="flex flex-col justify-between">
              <h2 className="text-sm font-bold text-[#18213D] mb-2">Lead Source Breakdown</h2>
              <LeadSourceDonutSVG segments={sourceSegments} totalLeads={248} />
            </Card>
          </div>
        </div>
      )}

      {/* D27: PIPELINE FUNNEL REPORT */}
      {activeTab === 'funnel' && (
        <Card className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#18213D]">
                Pipeline Stage Funnel Report (D27)
              </h2>
              <p className="text-xs text-[#667085]">
                Stage counts, BDT sums, and stage-to-stage progression ratios.
              </p>
            </div>
            <span className="text-xs font-bold text-[#18213D]">
              Open Pipeline: ৳ 1,24,50,000
            </span>
          </div>

          <div className="max-w-xl mx-auto py-2">
            <FunnelChartSVG
              stages={stageBars.slice(0, 4).map((b) => ({
                name: b.label,
                count: b.count,
                value: b.value,
                color: b.color,
              }))}
              totalCount={37}
              totalValue={12450000}
            />
          </div>

          <table className="w-full text-left text-xs border-t border-[#DCE1EE]">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Pipeline Stage</th>
                <th className="py-2.5 px-3 font-semibold text-center">Deal Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Stage Value (BDT)</th>
                <th className="py-2.5 px-4 font-semibold text-right">Conversion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {stageBars.map((s, idx) => (
                <tr key={s.label}>
                  <td className="py-2.5 px-4 font-bold text-[#18213D]">{s.label}</td>
                  <td className="py-2.5 px-3 text-center font-semibold">{s.count}</td>
                  <td className="py-2.5 px-3 text-right font-bold">{formatBDT(s.value)}</td>
                  <td className="py-2.5 px-4 text-right text-[#28A76A] font-semibold">
                    {idx === 0 ? '100%' : `${Math.round((s.count / 14) * 100)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* D28: LEAD SOURCE REPORT */}
      {activeTab === 'sources' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">
              Lead Source Distribution & Conversion Report (D28)
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Acquisition Source</th>
                <th className="py-2.5 px-3 font-semibold text-center">Leads Count</th>
                <th className="py-2.5 px-3 font-semibold text-center">Share %</th>
                <th className="py-2.5 px-3 font-semibold text-center">Won Deals</th>
                <th className="py-2.5 px-4 font-semibold text-right">Won Revenue (BDT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Website</td>
                <td className="py-3 px-3 text-center">69</td>
                <td className="py-3 px-3 text-center">28%</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">5</td>
                <td className="py-3 px-4 text-right font-bold">৳ 18,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Facebook Ads</td>
                <td className="py-3 px-3 text-center">55</td>
                <td className="py-3 px-3 text-center">22%</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">3</td>
                <td className="py-3 px-4 text-right font-bold">৳ 9,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Referral</td>
                <td className="py-3 px-3 text-center">40</td>
                <td className="py-3 px-3 text-center">16%</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">3</td>
                <td className="py-3 px-4 text-right font-bold">৳ 11,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Trade Fair</td>
                <td className="py-3 px-3 text-center">30</td>
                <td className="py-3 px-3 text-center">12%</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">1</td>
                <td className="py-3 px-4 text-right font-bold">৳ 3,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Cold Call</td>
                <td className="py-3 px-3 text-center">25</td>
                <td className="py-3 px-3 text-center">10%</td>
                <td className="py-3 px-3 text-center font-bold text-[#667085]">0</td>
                <td className="py-3 px-4 text-right font-bold">৳ 0</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* D29: SALESPERSON PERFORMANCE REPORT */}
      {activeTab === 'performance' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">
              Salesperson Performance Scorecard (D29)
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Sales Representative</th>
                <th className="py-2.5 px-3 font-semibold">Team</th>
                <th className="py-2.5 px-3 font-semibold text-center">Leads</th>
                <th className="py-2.5 px-3 font-semibold text-center">Activities</th>
                <th className="py-2.5 px-3 font-semibold text-center">Won Deals</th>
                <th className="py-2.5 px-3 font-semibold text-center">Win Rate</th>
                <th className="py-2.5 px-4 font-semibold text-right">Won Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-bold text-[#18213D]">Rafiq Ahmed</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">38</td>
                <td className="py-3 px-3 text-center">114</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">3</td>
                <td className="py-3 px-3 text-center font-semibold text-[#28A76A]">32%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 12,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-[#18213D]">Mitu Ahmed</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">42</td>
                <td className="py-3 px-3 text-center">128</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">2</td>
                <td className="py-3 px-3 text-center font-semibold text-[#28A76A]">28%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 8,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-[#18213D]">Sabbir Hossain</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">26</td>
                <td className="py-3 px-3 text-center">82</td>
                <td className="py-3 px-3 text-center font-bold text-[#28A76A]">1</td>
                <td className="py-3 px-3 text-center font-semibold text-[#E3A02B]">19%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 4,50,000</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* D30: SALES TARGETS REPORT WITH TARGET SETTING */}
      {activeTab === 'targets' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#18213D]">
                Monthly Sales Targets vs. Achieved (D30)
              </h2>
              <p className="text-xs text-[#667085]">
                Managers and Admins can configure monthly BDT targets per representative.
              </p>
            </div>
            {currentUser.role !== 'executive' && (
              <Button
                size="sm"
                icon={<Edit className="w-3.5 h-3.5" />}
                onClick={() => setIsTargetModalOpen(true)}
              >
                Set Monthly Target
              </Button>
            )}
          </div>

          <div className="space-y-4 pt-2">
            {users.map((u, idx) => {
              const achieved = idx === 0 ? 1800000 : idx === 1 ? 850000 : 950000;
              const pct = Math.min(100, Math.round((achieved / u.targetThisMonth) * 100));
              return (
                <div key={u.id} className="p-3 rounded-[5px] border border-[#DCE1EE]">
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>
                      {u.name} <span className="text-[#667085]">({u.teamName})</span>
                    </span>
                    <span className="text-[#18213D]">
                      {formatBDT(achieved)} / {formatBDT(u.targetThisMonth)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-[#F0F2FA] rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#28A76A] h-2.5 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* D31: LOST DEAL ANALYSIS */}
      {activeTab === 'loss' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">
              Lost Deal Root Cause Analysis (D31)
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Loss Reason</th>
                <th className="py-2.5 px-3 font-semibold text-center">Lost Deals</th>
                <th className="py-2.5 px-3 font-semibold text-center">Share %</th>
                <th className="py-2.5 px-4 font-semibold text-right">Lost BDT Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-bold text-[#DB5867]">Price</td>
                <td className="py-3 px-3 text-center font-bold">2</td>
                <td className="py-3 px-3 text-center">50%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 6,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-[#DB5867]">Competitor</td>
                <td className="py-3 px-3 text-center font-bold">1</td>
                <td className="py-3 px-3 text-center">25%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 5,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-[#DB5867]">No Budget</td>
                <td className="py-3 px-3 text-center font-bold">1</td>
                <td className="py-3 px-3 text-center">25%</td>
                <td className="py-3 px-4 text-right font-bold">৳ 3,00,000</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* D32: SALES FORECAST REPORT */}
      {activeTab === 'forecast' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#DCE1EE]">
              <h2 className="text-sm font-bold text-[#18213D]">
                Expected Close: This Month (Nov 2026)
              </h2>
              <Badge variant="primary">5 Deals</Badge>
            </div>
            <div className="text-2xl font-bold text-[#28A76A]">৳ 53,50,000</div>
            <p className="text-xs text-[#667085]">
              Includes deals in Proposal Sent (৳ 15,00,000) and Negotiation (৳ 38,50,000).
            </p>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#DCE1EE]">
              <h2 className="text-sm font-bold text-[#18213D]">
                Expected Close: Next Month (Dec 2026)
              </h2>
              <Badge variant="info">4 Deals</Badge>
            </div>
            <div className="text-2xl font-bold text-[#6558DC]">৳ 38,00,000</div>
            <p className="text-xs text-[#667085]">
              Includes Apex ERP Implementation (৳ 12,00,000) and Skyline CRM Project (৳ 10,00,000).
            </p>
          </Card>
        </div>
      )}

      {/* SET MONTHLY TARGET MODAL (D30) */}
      <Modal
        isOpen={isTargetModalOpen}
        onClose={() => setIsTargetModalOpen(false)}
        title="Set Monthly Sales Quota (D30)"
      >
        <form onSubmit={handleSaveTarget} className="space-y-4">
          <Select
            label="Select Sales Representative"
            value={selectedUserIdForTarget}
            onChange={(e) => {
              setSelectedUserIdForTarget(e.target.value);
              const u = users.find((usr) => usr.id === e.target.value);
              if (u) setNewTargetAmount(u.targetThisMonth);
            }}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.teamName})
              </option>
            ))}
          </Select>
          <TextInput
            label="Monthly Target (BDT ৳) *"
            type="number"
            value={newTargetAmount}
            onChange={(e) => setNewTargetAmount(Number(e.target.value))}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsTargetModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Update Target</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
