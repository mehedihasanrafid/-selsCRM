import { apiRequest } from '../../../services/api/apiClient';
import {buildDemoReport} from '../model/demoReports';
import type {DashboardPeriod} from '../../dashboard/model/dashboardMetrics';
import React, { useEffect, useMemo, useState } from 'react';
import { Download, Calendar, Edit } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Modal, TextInput, Select } from '../../../shared/ui';
import {
  FunnelChartSVG,
  LeadSourceDonutSVG,
  StageBarChartSVG,
} from '../../../shared/charts';
import { formatBDT, exportToCSV } from '../../../shared/utils/formatters';

export const ReportsPage: React.FC = () => {
  const crm = useCRM();
  const { currentUser, users, updateUser, mode, showToast } = crm;
  const [activeTab, setActiveTab] = useState<
    'overview' | 'funnel' | 'sources' | 'performance' | 'targets' | 'loss' | 'forecast'
  >('overview');
  const [dateRange, setDateRange] = useState<DashboardPeriod>('month');
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [selectedUserIdForTarget, setSelectedUserIdForTarget] = useState(users[0]?.id || 'u-1');
  const [newTargetAmount, setNewTargetAmount] = useState(2500000);

  const demo = useMemo(()=>buildDemoReport(crm,dateRange),[crm,dateRange]);
  const [serverReport, setServerReport] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(()=>{
    if (mode !== 'api') return;
    const controller=new AbortController();setServerReport(null);setError('');
    apiRequest(`/reports/${activeTab}?period=${dateRange}`,{signal:controller.signal}).then(response=>setServerReport(response.data)).catch(err=>{if(!controller.signal.aborted)setError(err.message);});
    return ()=>controller.abort();
  },[mode,activeTab,dateRange,users]);
  const report:any = mode === 'api' ? serverReport : demo;
  const stageBars:any[] = report?.stageBars || [];
  const sourceSegments:any[] = report?.sourceSegments || [];
  const tableRows:any[] = activeTab === 'sources' ? report?.sources || [] : activeTab === 'performance' ? report?.salespeople || [] : activeTab === 'targets' ? report?.targets || [] : activeTab === 'loss' ? report?.reasons || [] : activeTab === 'forecast' ? [report?.thisMonth,report?.nextMonth].filter(Boolean) : stageBars;
  const handleExportCurrentReport = () => {
    if (!report) {showToast('Wait for the report to load.','info');return;}
    exportToCSV(`salesdesk_${activeTab}_${dateRange}.csv`,tableRows);
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((await updateUser(selectedUserIdForTarget, { targetThisMonth: Number(newTargetAmount) })) === false) return;
    setIsTargetModalOpen(false);
    if (mode === 'api') setServerReport(null);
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
              onChange={(e) => setDateRange(e.target.value as DashboardPeriod)}
              className="bg-transparent focus:outline-none cursor-pointer font-semibold text-[#18213D]"
            >
              <option value="month">This month</option>
              <option value="lastMonth">Last month</option>
              <option value="quarter">This quarter</option>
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

      {mode === 'api' && !report && <p role={error ? "alert" : "status"}>{error || 'Loading report…'}</p>}
      {/* 7 Report Navigation Tabs */}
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

      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Total Leads</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">{report?.totalLeads || 0}</span>
                <span className="text-xs font-bold text-[#28A76A]"></span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Deals Won</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">{report?.dealsWon || 0}</span>
                <span className="text-xs font-bold text-[#28A76A]"></span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Win Rate</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-2xl font-bold text-[#18213D]">{report?.winRatePct || 0}%</span>
                <span className="text-xs font-bold text-[#28A76A]"></span>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#667085]">Total Won Value</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl font-bold text-[#18213D]">{formatBDT(report?.totalWonValue || 0)}</span>
                <span className="text-xs font-bold text-[#28A76A]"></span>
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
              <LeadSourceDonutSVG segments={sourceSegments} totalLeads={report?.totalLeads || 0} />
            </Card>
          </div>
        </div>
      )}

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
              Open Pipeline: {formatBDT(report?.openPipelineValue || 0)}
            </span>
          </div>

          <div className="max-w-xl mx-auto py-2">
            <FunnelChartSVG
              stages={stageBars.filter(s=>!s.isWon&&!s.isLost).map((b) => ({
                name: b.label,
                count: b.count,
                value: b.value,
                color: b.color,
              }))}
              totalCount={report?.openPipelineCount || 0}
              totalValue={report?.openPipelineValue || 0}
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
                    {stageBars[0]?.count ? `${Math.round(s.count/stageBars[0].count*100)}%` : '0%'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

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
              {tableRows.map((row,index)=><tr key={row.userId || row.source || row.reason || index}><td className="py-3 px-4 font-semibold text-[#18213D]">{row.source ?? '—'}</td><td className="py-3 px-4 text-center">{row.leadsCount ?? '—'}</td><td className="py-3 px-4 text-center">{row.sharePercent ?? '—'+ '%'}</td><td className="py-3 px-4 text-center">{row.wonDeals ?? '—'}</td><td className="py-3 px-4 text-center">{formatBDT(row.wonRevenue)}</td></tr>)}
            </tbody>
          </table>
        </Card>
      )}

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
              {tableRows.map((row,index)=><tr key={row.userId || row.source || row.reason || index}><td className="py-3 px-4 font-semibold text-[#18213D]">{row.name ?? '—'}</td><td className="py-3 px-4 text-center">{row.teamName ?? '—'}</td><td className="py-3 px-4 text-center">{row.leadsHandled ?? '—'}</td><td className="py-3 px-4 text-center">{row.activitiesLogged ?? '—'}</td><td className="py-3 px-4 text-center">{row.wonDeals ?? '—'}</td><td className="py-3 px-4 text-center">{row.winRatePercent ?? '—'+ '%'}</td><td className="py-3 px-4 text-center">{formatBDT(row.wonRevenue)}</td></tr>)}
            </tbody>
          </table>
        </Card>
      )}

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
            {currentUser.role !== 'executive' && dateRange === 'month' && (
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
            {(report?.targets || []).map((target:any) => {
              const u = {id:target.userId,name:target.name,teamName:target.teamName,targetThisMonth:target.target};
              const achieved = target.achieved;
              const pct = target.percent || 0;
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
              {tableRows.map((row,index)=><tr key={row.userId || row.source || row.reason || index}><td className="py-3 px-4 font-semibold text-[#18213D]">{row.reason ?? '—'}</td><td className="py-3 px-4 text-center">{row.lostDeals ?? '—'}</td><td className="py-3 px-4 text-center">{row.sharePercent ?? '—'+ '%'}</td><td className="py-3 px-4 text-center">{formatBDT(row.lostValue)}</td></tr>)}
            </tbody>
          </table>
        </Card>
      )}

      {activeTab === 'forecast' && <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{tableRows.map(bucket=><Card key={bucket.label} className="space-y-3"><div className="flex items-center justify-between pb-2 border-b border-[#DCE1EE]"><h2 className="text-sm font-bold text-[#18213D]">Expected close: {bucket.label}</h2><Badge variant="primary">{bucket.dealsCount} Deals</Badge></div><div className="text-2xl font-bold text-[#28A76A]">{formatBDT(bucket.totalValue)}</div>{bucket.stages.map((stage:any)=><p key={stage.stageId || stage.stageName} className="text-xs text-[#667085]">{stage.stageName}: {stage.count} deals · {formatBDT(stage.value)}</p>)}</Card>)}</div>}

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
