import React, { useState } from 'react';
import {
  BarChart3,
  PieChart,
  Target,
  FileSpreadsheet,
  Download,
  Calendar,
  ArrowUpRight,
  UserCheck,
  TrendingUp,
} from 'lucide-react';
import { Card, Button, Badge } from '../components/common/UIComponents';
import { formatBDT } from '../utils/formatters';

export const ReportsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'funnel' | 'sources' | 'performance' | 'targets' | 'loss'>('funnel');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Reports & Sales Analytics</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Deep insights into conversion funnels, rep performance, target achievement and loss analysis.
          </p>
        </div>

        <Button size="sm" variant="outline" icon={<Download className="w-3.5 h-3.5" />}>
          Export CSV
        </Button>
      </div>

      {/* Report Navigation Tabs (D26) */}
      <div className="flex items-center gap-1.5 border-b border-[#DCE1EE] pb-2 text-xs overflow-x-auto">
        <button
          onClick={() => setActiveTab('funnel')}
          className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors ${
            activeTab === 'funnel' ? 'bg-[#6558DC] text-white shadow-2xs' : 'text-[#667085] hover:bg-white'
          }`}
        >
          Pipeline Funnel (D27)
        </button>
        <button
          onClick={() => setActiveTab('sources')}
          className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors ${
            activeTab === 'sources' ? 'bg-[#6558DC] text-white shadow-2xs' : 'text-[#667085] hover:bg-white'
          }`}
        >
          Lead Sources (D28)
        </button>
        <button
          onClick={() => setActiveTab('performance')}
          className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors ${
            activeTab === 'performance' ? 'bg-[#6558DC] text-white shadow-2xs' : 'text-[#667085] hover:bg-white'
          }`}
        >
          Rep Performance (D29)
        </button>
        <button
          onClick={() => setActiveTab('targets')}
          className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors ${
            activeTab === 'targets' ? 'bg-[#6558DC] text-white shadow-2xs' : 'text-[#667085] hover:bg-white'
          }`}
        >
          Sales Targets (D30)
        </button>
        <button
          onClick={() => setActiveTab('loss')}
          className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors ${
            activeTab === 'loss' ? 'bg-[#6558DC] text-white shadow-2xs' : 'text-[#667085] hover:bg-white'
          }`}
        >
          Loss Analysis (D31)
        </button>
      </div>

      {/* 1. PIPELINE FUNNEL REPORT (D27) */}
      {activeTab === 'funnel' && (
        <Card className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#18213D]">Pipeline Stage Funnel Analysis</h2>
              <p className="text-xs text-[#667085]">Conversion ratios across Software Projects pipeline.</p>
            </div>
            <span className="text-xs font-semibold text-[#18213D]">Total Pipeline: ৳ 1,24,50,000</span>
          </div>

          <div className="space-y-4 max-w-2xl mx-auto py-4">
            <div className="bg-[#6558DC]/10 p-3 rounded-[5px] border border-[#6558DC]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#18213D]">1. New Leads Contacted</span>
              <span className="text-xs font-bold text-[#6558DC]">14 deals · ৳ 38,00,000 (100%)</span>
            </div>
            <div className="w-11/12 mx-auto bg-[#3B82F6]/10 p-3 rounded-[5px] border border-[#3B82F6]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#18213D]">2. Technical Contact Established</span>
              <span className="text-xs font-bold text-[#3B82F6]">10 deals · ৳ 25,00,000 (71%)</span>
            </div>
            <div className="w-9/12 mx-auto bg-[#8B5CF6]/10 p-3 rounded-[5px] border border-[#8B5CF6]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#18213D]">3. Proposal Sent & Evaluated</span>
              <span className="text-xs font-bold text-[#8B5CF6]">6 deals · ৳ 28,00,000 (60%)</span>
            </div>
            <div className="w-7/12 mx-auto bg-[#E3A02B]/10 p-3 rounded-[5px] border border-[#E3A02B]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#18213D]">4. Contract Negotiation</span>
              <span className="text-xs font-bold text-[#D97706]">5 deals · ৳ 33,50,000 (83%)</span>
            </div>
            <div className="w-6/12 mx-auto bg-[#28A76A]/10 p-3 rounded-[5px] border border-[#28A76A]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#18213D]">5. Won (Revenue Recognized)</span>
              <span className="text-xs font-bold text-[#28A76A]">12 deals · ৳ 42,00,000</span>
            </div>
          </div>
        </Card>
      )}

      {/* 2. LEAD SOURCE REPORT (D28) */}
      {activeTab === 'sources' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">Lead Source Conversion Report</h2>
            <p className="text-xs text-[#667085]">Source acquisition volume vs closed deals.</p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Acquisition Channel</th>
                <th className="py-2.5 px-3 font-semibold text-center">Leads Captured</th>
                <th className="py-2.5 px-3 font-semibold text-center">Share %</th>
                <th className="py-2.5 px-3 font-semibold text-center">Won Deals</th>
                <th className="py-2.5 px-4 font-semibold text-right">Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Website (Organic & Direct)</td>
                <td className="py-3 px-3 text-center">69</td>
                <td className="py-3 px-3 text-center font-medium">28%</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">5</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 18,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Facebook Ads & Social</td>
                <td className="py-3 px-3 text-center">55</td>
                <td className="py-3 px-3 text-center font-medium">22%</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">3</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 9,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Client Referral & Word of Mouth</td>
                <td className="py-3 px-3 text-center">40</td>
                <td className="py-3 px-3 text-center font-medium">16%</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">3</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 11,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Trade Fair (BASIS SoftExpo)</td>
                <td className="py-3 px-3 text-center">30</td>
                <td className="py-3 px-3 text-center font-medium">12%</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">1</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 3,00,000</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* 3. SALESPERSON PERFORMANCE REPORT (D29) */}
      {activeTab === 'performance' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">Salesperson Individual Performance Scorecard</h2>
            <p className="text-xs text-[#667085]">Quota tracking, conversion rates and generated revenue.</p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Sales Representative</th>
                <th className="py-2.5 px-3 font-semibold">Team</th>
                <th className="py-2.5 px-3 font-semibold text-center">Leads Handled</th>
                <th className="py-2.5 px-3 font-semibold text-center">Deals Won</th>
                <th className="py-2.5 px-3 font-semibold text-center">Win Rate</th>
                <th className="py-2.5 px-4 font-semibold text-right">Revenue (BDT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Rafiq Ahmed</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">38</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">3</td>
                <td className="py-3 px-3 text-center font-semibold text-[#28A76A]">32%</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 12,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Mitu Ahmed</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">42</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">2</td>
                <td className="py-3 px-3 text-center font-semibold text-[#28A76A]">28%</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 8,50,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#18213D]">Sabbir Hossain</td>
                <td className="py-3 px-3 text-[#667085]">Team Alpha</td>
                <td className="py-3 px-3 text-center">26</td>
                <td className="py-3 px-3 text-center text-[#28A76A] font-bold">1</td>
                <td className="py-3 px-3 text-center font-semibold text-[#E3A02B]">19%</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 4,50,000</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* 4. TARGETS REPORT (D30) */}
      {activeTab === 'targets' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18213D]">Monthly Sales Targets vs Achieved</h2>
            <Badge variant="primary">November 2026</Badge>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Team Alpha — Farhad Islam</span>
                <span className="text-[#28A76A]">৳ 18,00,000 / ৳ 25,00,000 (72%)</span>
              </div>
              <div className="w-full bg-[#F0F2FA] rounded-full h-3">
                <div className="bg-[#28A76A] h-3 rounded-full" style={{ width: '72%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Team Bravo — Karim Ullah</span>
                <span className="text-[#28A76A]">৳ 14,00,000 / ৳ 20,00,000 (70%)</span>
              </div>
              <div className="w-full bg-[#F0F2FA] rounded-full h-3">
                <div className="bg-[#3B82F6] h-3 rounded-full" style={{ width: '70%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Team Charlie — Nasrin Akter</span>
                <span className="text-[#E3A02B]">৳ 10,00,000 / ৳ 15,00,000 (67%)</span>
              </div>
              <div className="w-full bg-[#F0F2FA] rounded-full h-3">
                <div className="bg-[#E3A02B] h-3 rounded-full" style={{ width: '67%' }} />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 5. LOSS ANALYSIS (D31) */}
      {activeTab === 'loss' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-4 border-b border-[#DCE1EE]">
            <h2 className="text-sm font-bold text-[#18213D]">Lost Deal Root Cause Analysis</h2>
            <p className="text-xs text-[#667085]">Categorized reasons for lost opportunities in BDT value.</p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Primary Loss Reason</th>
                <th className="py-2.5 px-3 font-semibold text-center">Lost Deals Count</th>
                <th className="py-2.5 px-4 font-semibold text-right">Lost Value (BDT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#DB5867]">Price (Budget mismatch)</td>
                <td className="py-3 px-3 text-center font-bold">2</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 6,00,000</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#DB5867]">Competitor (Chose alternative vendor)</td>
                <td className="py-3 px-3 text-center font-bold">1</td>
                <td className="py-3 px-4 text-right font-bold text-[#18213D]">৳ 5,00,000</td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};
