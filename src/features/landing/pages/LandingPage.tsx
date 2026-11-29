import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Kanban,
  Users,
  BarChart3,
  Sparkles,
  CalendarCheck,
  Building2,
  ChevronDown,
  Play,
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { FunnelChartSVG, LeadSourceDonutSVG } from '../../../shared/charts';
import { formatBDT } from '../../../shared/utils/formatters';
import { UserRole } from '../../../types';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { switchRole, visibleLeads, visibleDeals } = useCRM();

  const [activeFeatureTab, setActiveFeatureTab] = useState<
    'dashboard' | 'kanban' | 'leads' | 'account360' | 'mobile'
  >('dashboard');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleLaunchWithRole = async (role: UserRole, path = '/dashboard') => {
    await switchRole(role);
    navigate(path);
  };

  const heroFunnelStages = [
    { name: 'New', count: 14, value: 3800000, color: '#6558DC' },
    { name: 'Contacted', count: 10, value: 2500000, color: '#3B82F6' },
    { name: 'Proposal Sent', count: 6, value: 2800000, color: '#0EA5E9' },
    { name: 'Negotiation', count: 5, value: 3350000, color: '#14B8A6' },
  ];

  const heroSourceSegments = [
    { label: 'Website', count: 69, percent: 28, color: '#6558DC' },
    { label: 'Facebook Ads', count: 55, percent: 22, color: '#3B82F6' },
    { label: 'Referral', count: 40, percent: 16, color: '#14B8A6' },
    { label: 'Trade Fair', count: 30, percent: 12, color: '#28A76A' },
    { label: 'Cold Call', count: 25, percent: 10, color: '#E3A02B' },
    { label: 'Other', count: 29, percent: 12, color: '#CBD5E1' },
  ];

  const faqs = [
    {
      q: 'Is SalesDesk CRM tailored for Bangladeshi enterprise sales workflows?',
      a: 'Yes. SalesDesk natively formats all contract values and quotas in Bangladeshi Taka (৳) using South Asian Lakh/Crore numbering (e.g., ৳ 1,24,50,000), normalizes +880 mobile numbers, operates in Asia/Dhaka (GMT+6) time, and supports corporate BIN/e-TIN fields and 7.5% software VAT quotations.',
    },
    {
      q: 'How does the 3-role permission architecture (Admin, Manager, Executive) work?',
      a: 'Sales Executives manage their own assigned leads, deals, and tasks. Sales Managers oversee their entire team (e.g., Team Alpha), reassign leads, and set monthly team quotas. Administrators govern all teams, configure multi-pipelines, build custom fields, inspect the immutable audit log, and restore soft-deleted records within 30 days.',
    },
    {
      q: 'What happens when a sales rep converts a qualified lead?',
      a: 'Our Atomic Lead Conversion Wizard creates the Contact, links or creates the Corporate Account (Company), and opens an active Deal in your chosen pipeline in one step while preserving the entire historical call and note timeline.',
    },
    {
      q: 'Is the frontend seed data ready to connect to a real SQL / REST backend?',
      a: 'Yes. Every record is normalized with primary and foreign keys (owner_id, team_id, company_id, contact_id, pipeline_id, stage_id, JSONB custom_fields) and can be exported with one click as a complete relational JSON seed from the Settings page.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7FC] text-[#18213D] font-sans selection:bg-[#6558DC]/20">
      {/* STICKY MARKETING NAVBAR */}
      <header className="sticky top-0 z-40 h-16 bg-[#172348]/95 backdrop-blur-md border-b border-white/10 text-white px-4 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-end gap-0.5 h-6">
            <span className="w-1.5 h-3 bg-[#6558DC] rounded-xs" />
            <span className="w-1.5 h-4.5 bg-[#818CF8] rounded-xs" />
            <span className="w-1.5 h-6 bg-[#38BDF8] rounded-xs" />
          </div>
          <span className="font-bold text-base tracking-tight">SalesDesk CRM</span>
          <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#6558DC]/30 border border-[#818CF8]/40 text-[#E0E7FF]">
            Enterprise v2.0
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-white/80">
          <a href="#features" className="hover:text-white transition-colors">
            Platform Features
          </a>
          <a href="#workflow" className="hover:text-white transition-colors">
            Sales Workflow
          </a>
          <a href="#roles" className="hover:text-white transition-colors">
            Role Personas
          </a>
          <a href="#pricing" className="hover:text-white transition-colors">
            Pricing (BDT)
          </a>
          <a href="#faq" className="hover:text-white transition-colors">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/login')}
            className="px-3.5 py-1.5 rounded-[5px] text-xs font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 rounded-[5px] text-xs font-bold bg-[#6558DC] hover:bg-[#5649CB] text-white shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <span>Open CRM Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-b from-[#172348] via-[#1C2A56] to-[#172348] text-white pt-14 pb-20 px-4 md:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#E0E7FF]">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                Complete B2B Revenue Platform · Leads, Kanban Deals, CPQ Quotes & Account 360°
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15]">
              Close More Enterprise Deals in{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#818CF8] to-[#38BDF8]">
                Bangladeshi Taka (৳)
              </span>{' '}
              with Total Pipeline Clarity
            </h1>

            <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-2xl mx-auto">
              Purpose-built for high-performing sales teams. Capture and score incoming leads,
              automate atomic lead conversions, manage multi-pipeline Kanban boards, and generate
              VAT-compliant BDT commercial proposals in seconds.
            </p>

            {/* Primary Hero CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 rounded-[6px] bg-[#6558DC] hover:bg-[#5649CB] text-white font-bold text-sm shadow-xl flex items-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Launch Interactive CRM Demo</span>
              </button>
              <button
                onClick={() => navigate('/deals')}
                className="px-5 py-3 rounded-[6px] bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <Kanban className="w-4 h-4 text-[#38BDF8]" />
                <span>Explore Deal Kanban ({visibleDeals.length} Deals)</span>
              </button>
              <button
                onClick={() => navigate('/leads')}
                className="px-5 py-3 rounded-[6px] bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#28A76A]" />
                <span>Inspect {visibleLeads.length} Seeded Leads</span>
              </button>
            </div>

            {/* Quick Persona Launch Bar */}
            <div className="pt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-white/70">
              <span>Instant Role Preview:</span>
              <button
                onClick={() => handleLaunchWithRole('manager', '/dashboard')}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
              >
                👨‍💼 Farhad Islam (Sales Manager)
              </button>
              <button
                onClick={() => handleLaunchWithRole('executive', '/dashboard')}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
              >
                👩‍💼 Mitu Ahmed (Sales Executive)
              </button>
              <button
                onClick={() => handleLaunchWithRole('admin', '/dashboard')}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
              >
                🛡️ Zahir Ahmed (System Admin)
              </button>
            </div>
          </div>

          {/* LIVE INTERACTIVE HERO BROWSER PREVIEW */}
          <div className="mt-12 bg-[#F6F7FC] text-[#18213D] rounded-[10px] shadow-2xl border-4 border-white/15 overflow-hidden">
            {/* Fake Browser Chrome */}
            <div className="bg-[#111A36] text-white px-4 py-2.5 flex items-center justify-between text-xs border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#DB5867]" />
                <span className="w-3 h-3 rounded-full bg-[#E3A02B]" />
                <span className="w-3 h-3 rounded-full bg-[#28A76A]" />
                <span className="ml-3 px-3 py-0.5 rounded bg-white/10 text-white/80 font-mono text-[11px]">
                  app.salesdesk.com.bd/dashboard — Sales Manager Overview
                </span>
              </div>
              <button
                onClick={() => navigate('/dashboard')}
                className="text-[11px] font-semibold text-[#38BDF8] hover:underline cursor-pointer"
              >
                Open Full Screen →
              </button>
            </div>

            {/* Embedded Live Dashboard Preview */}
            <div className="p-5 space-y-4">
              {/* 4 Tinted KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#EEF6FF] border border-[#D0E4FF] rounded-[6px] p-3.5">
                  <div className="text-xs font-semibold text-[#667085]">New Leads</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-[#18213D]">248</span>
                    <span className="text-[11px] font-bold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded">
                      ▲ +18%
                    </span>
                  </div>
                  <div className="text-[11px] text-[#667085] mt-1">vs. 210 last month</div>
                </div>

                <div className="bg-[#F3F1FF] border border-[#DED9FF] rounded-[6px] p-3.5">
                  <div className="text-xs font-semibold text-[#667085]">Open Deals</div>
                  <div className="flex items-baseline gap-2.5 mt-1">
                    <span className="text-2xl font-bold text-[#18213D]">37</span>
                    <span className="text-xs font-bold text-[#6558DC]">৳ 1,24,50,000</span>
                  </div>
                  <div className="text-[11px] text-[#667085] mt-1">Across 3 active pipelines</div>
                </div>

                <div className="bg-[#ECFDF3] border border-[#C6F6D5] rounded-[6px] p-3.5">
                  <div className="text-xs font-semibold text-[#667085]">Won This Month</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-[#18213D]">12</span>
                    <span className="text-[11px] font-bold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded">
                      ▲ +33%
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#16A34A] mt-1">৳ 42,00,000</div>
                </div>

                <div className="bg-[#FFF4ED] border border-[#FED7AA] rounded-[6px] p-3.5">
                  <div className="text-xs font-semibold text-[#667085]">Target Achievement</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-[#18213D]">70%</span>
                    <span className="text-[11px] font-bold text-[#6558DC] bg-[#E0E7FF] px-1.5 py-0.5 rounded">
                      On Track
                    </span>
                  </div>
                  <div className="text-[11px] text-[#667085] mt-1">
                    ৳ 42,00,000 / ৳ 60,00,000
                  </div>
                </div>
              </div>

              {/* Live SVG Charts inside Hero Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-[#DCE1EE] rounded-[6px] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#18213D]">
                      Sales Funnel (Open Deals)
                    </span>
                    <button
                      onClick={() => navigate('/deals')}
                      className="text-[11px] text-[#6558DC] font-semibold hover:underline cursor-pointer"
                    >
                      Interactive Kanban →
                    </button>
                  </div>
                  <FunnelChartSVG
                    stages={heroFunnelStages}
                    totalCount={37}
                    totalValue={12450000}
                    onStageClick={() => navigate('/deals')}
                  />
                </div>

                <div className="bg-white border border-[#DCE1EE] rounded-[6px] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#18213D]">
                      Leads by Acquisition Source
                    </span>
                    <button
                      onClick={() => navigate('/reports')}
                      className="text-[11px] text-[#6558DC] font-semibold hover:underline cursor-pointer"
                    >
                      7 Sales Reports →
                    </button>
                  </div>
                  <LeadSourceDonutSVG segments={heroSourceSegments} totalLeads={248} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ENTERPRISE SOCIAL PROOF STRIP */}
      <section className="py-8 bg-white border-b border-[#DCE1EE] px-4">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#667085]">
            Pre-Seeded with Realistic Accounts from Leading Bangladeshi Industries
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10 text-xs sm:text-sm font-bold text-[#18213D]/70">
            <span>Apex Industries Ltd.</span>
            <span>·</span>
            <span>Square Pharmaceuticals PLC</span>
            <span>·</span>
            <span>City Bank PLC</span>
            <span>·</span>
            <span>Walton Hi-Tech</span>
            <span>·</span>
            <span>bKash Limited</span>
            <span>·</span>
            <span>Skyline Group</span>
            <span>·</span>
            <span>GreenTech Solutions</span>
          </div>
        </div>
      </section>

      {/* INTERACTIVE MODULE SHOWCASE */}
      <section id="features" className="py-16 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6558DC]">
            43 Primary Screens · 72 Reusable Components
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#18213D]">
            Everything Your Revenue Team Needs in One Unified Workspace
          </h2>
          <p className="text-xs sm:text-sm text-[#667085]">
            Click any module below to preview its capabilities or jump straight into the live
            screen.
          </p>
        </div>

        {/* Feature Switcher Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'dashboard', label: '1. Role Dashboards & Analytics', icon: BarChart3 },
            { id: 'kanban', label: '2. Multi-Pipeline Kanban & CPQ', icon: Kanban },
            { id: 'leads', label: '3. Lead Scoring & Atomic Conversion', icon: Users },
            { id: 'account360', label: '4. Account 360° & Buying Committee', icon: Building2 },
            { id: 'mobile', label: '5. My Day Agenda & Weekly Calendar', icon: CalendarCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveFeatureTab(tab.id as any)}
                className={`px-4 py-2.5 rounded-[6px] text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeFeatureTab === tab.id
                    ? 'bg-[#6558DC] text-white shadow-md'
                    : 'bg-white border border-[#DCE1EE] text-[#18213D] hover:bg-[#F0F2FA]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Feature Detail Card */}
        <div className="bg-white border border-[#DCE1EE] rounded-[8px] p-6 md:p-8 shadow-sm">
          {activeFeatureTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="px-2.5 py-1 rounded bg-[#6558DC]/10 text-[#6558DC] text-xs font-bold">
                  Screens D02, D03, D04 & D26–D32
                </span>
                <h3 className="text-xl font-bold text-[#18213D]">
                  Real-Time Sales Manager, Executive & Admin Dashboards
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  Monitor team quota achievement (`৳ 42,00,000 / ৳ 60,00,000`), stage-by-stage
                  funnel conversion rates, lead acquisition channels, and individual salesperson
                  win rates without exporting spreadsheets.
                </p>
                <ul className="space-y-2 text-xs text-[#18213D]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>3-Team comparative performance table (Team Alpha, Bravo, Charlie)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>7 dedicated analytical reports with 1-click CSV export</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Toggle between Design Board baseline and Live Kanban counts</span>
                  </li>
                </ul>
                <div className="pt-2 flex gap-2.5">
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2 rounded-[5px] bg-[#6558DC] text-white text-xs font-bold hover:bg-[#5649CB] cursor-pointer"
                  >
                    Open Manager Dashboard →
                  </button>
                  <button
                    onClick={() => navigate('/reports')}
                    className="px-4 py-2 rounded-[5px] border border-[#DCE1EE] text-[#18213D] text-xs font-semibold hover:bg-[#F6F7FC] cursor-pointer"
                  >
                    Explore 7 Reports
                  </button>
                </div>
              </div>
              <div className="lg:col-span-7 bg-[#F6F7FC] p-4 rounded-[6px] border border-[#DCE1EE] space-y-3 text-xs">
                <div className="font-bold text-[#18213D]">
                  Team Performance Snapshot (November 2026)
                </div>
                <div className="bg-white rounded border border-[#DCE1EE] divide-y divide-[#DCE1EE]">
                  {[
                    { team: 'Team Alpha (Farhad Islam)', leads: 92, won: 5, val: 1800000, target: 2500000, pct: 72 },
                    { team: 'Team Bravo (Karim Ullah)', leads: 87, won: 4, val: 1400000, target: 2000000, pct: 70 },
                    { team: 'Team Charlie (Nasrin Akter)', leads: 69, won: 3, val: 1000000, target: 1500000, pct: 67 },
                  ].map((r) => (
                    <div key={r.team} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#18213D]">{r.team}</div>
                        <div className="text-[11px] text-[#667085]">
                          {r.leads} New Leads · {r.won} Won Deals
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#28A76A]">
                          {formatBDT(r.val)} / {formatBDT(r.target)}
                        </div>
                        <div className="text-[11px] font-semibold text-[#18213D]">
                          {r.pct}% Quota Achieved
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeFeatureTab === 'kanban' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="px-2.5 py-1 rounded bg-[#28A76A]/10 text-[#28A76A] text-xs font-bold">
                  Screens D18–D21 & CPQ Builder
                </span>
                <h3 className="text-xl font-bold text-[#18213D]">
                  Drag-and-Drop Deal Kanban & Interactive BDT Quotation Builder
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  Manage multiple pipelines (*Software Projects*, *Cloud & Infrastructure*, *Annual
                  AMC*). Drag deals across stages, calculate weighted revenue forecasts by win
                  probability, and build line-item commercial quotes with VAT & discount.
                </p>
                <div className="pt-2 flex gap-2.5">
                  <button
                    onClick={() => navigate('/deals')}
                    className="px-4 py-2 rounded-[5px] bg-[#6558DC] text-white text-xs font-bold hover:bg-[#5649CB] cursor-pointer"
                  >
                    Open Deal Kanban Board →
                  </button>
                  <button
                    onClick={() => navigate('/deals/deal-1')}
                    className="px-4 py-2 rounded-[5px] border border-[#DCE1EE] text-[#18213D] text-xs font-semibold hover:bg-[#F6F7FC] cursor-pointer"
                  >
                    Try CPQ Quotation Builder
                  </button>
                </div>
              </div>
              <div className="lg:col-span-7 grid grid-cols-3 gap-2.5 text-xs">
                {[
                  { stage: 'New (3)', sum: '৳ 38,00,000', title: 'Apex ERP Implementation', comp: 'Apex Industries Ltd.', val: '৳ 12,00,000', tint: 'bg-[#EEF2FF] text-[#4338CA]' },
                  { stage: 'Proposal Sent (3)', sum: '৳ 28,00,000', title: 'GreenTech IT Infrastructure', comp: 'GreenTech Solutions', val: '৳ 15,00,000', tint: 'bg-[#E0F2FE] text-[#0369A1]' },
                  { stage: 'Negotiation (2)', sum: '৳ 33,50,000', title: 'City Bank Portal Upgrade', comp: 'City Bank PLC', val: '৳ 15,50,000', tint: 'bg-[#CCFBF1] text-[#0F766E]' },
                ].map((col) => (
                  <div key={col.stage} className="bg-[#F6F7FC] p-2.5 rounded border border-[#DCE1EE] space-y-2">
                    <div className={`p-2 rounded font-bold ${col.tint}`}>
                      <div>{col.stage}</div>
                      <div className="text-[11px]">{col.sum}</div>
                    </div>
                    <div className="bg-white p-2.5 rounded border border-[#DCE1EE] shadow-2xs space-y-1">
                      <div className="font-bold text-[#18213D]">{col.title}</div>
                      <div className="text-[11px] text-[#667085]">{col.comp}</div>
                      <div className="font-bold text-[#28A76A] pt-1">{col.val}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeFeatureTab === 'leads' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className="px-2.5 py-1 rounded bg-[#3B82F6]/10 text-[#2563EB] text-xs font-bold">
                  Screens D09–D11 & Workflows I03–I06
                </span>
                <h3 className="text-xl font-bold text-[#18213D]">
                  Lead Capture, Duplicate Prevention & Atomic Conversion
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  Every incoming lead is scored (`0–100`), checked for cross-lead and cross-contact
                  phone/email duplicates (`+880`), and equipped with a Quick Slide-Over Drawer and
                  a 3-column Activity Timeline.
                </p>
                <div className="pt-2 flex gap-2.5">
                  <button
                    onClick={() => navigate('/leads')}
                    className="px-4 py-2 rounded-[5px] bg-[#6558DC] text-white text-xs font-bold hover:bg-[#5649CB] cursor-pointer"
                  >
                    Open Leads Table →
                  </button>
                  <button
                    onClick={() => navigate('/leads/lead-1')}
                    className="px-4 py-2 rounded-[5px] border border-[#DCE1EE] text-[#18213D] text-xs font-semibold hover:bg-[#F6F7FC] cursor-pointer"
                  >
                    Inspect Lead Timeline (Tanvir Hasan)
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6 bg-[#F6F7FC] p-4 rounded-[6px] border border-[#DCE1EE] space-y-2.5 text-xs">
                <div className="font-bold text-[#18213D]">
                  Atomic Lead Conversion Flow (Workflow I06)
                </div>
                <div className="p-3 bg-white rounded border border-[#DCE1EE] flex items-center justify-between">
                  <span>1. Qualified Lead: <strong>Tanvir Hasan</strong></span>
                  <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#15803D] font-bold">
                    Score: 94/100
                  </span>
                </div>
                <div className="p-3 bg-white rounded border border-[#DCE1EE] space-y-1">
                  <div className="font-bold text-[#6558DC]">
                    ✓ Creates Contact + Corporate Account + Active Deal Atomically
                  </div>
                  <div className="text-[11px] text-[#667085]">
                    Preserves full activity history, tags, and custom fields without re-typing.
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeFeatureTab === 'account360' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className="px-2.5 py-1 rounded bg-[#E3A02B]/15 text-[#B45309] text-xs font-bold">
                  Screens D12–D17 & Workflow I09
                </span>
                <h3 className="text-xl font-bold text-[#18213D]">
                  Account 360° Buying Committee Org Chart & Contact Merge
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  Map complex enterprise accounts by stakeholder role (*Decision Maker*,
                  *Champion*, *Technical Evaluator*, *Financial Buyer*), track 5-stage customer
                  lifecycle progress, and merge duplicate contacts safely.
                </p>
                <div className="pt-2 flex gap-2.5">
                  <button
                    onClick={() => navigate('/companies/comp-1')}
                    className="px-4 py-2 rounded-[5px] bg-[#6558DC] text-white text-xs font-bold hover:bg-[#5649CB] cursor-pointer"
                  >
                    Open Apex Industries Account 360° →
                  </button>
                  <button
                    onClick={() => navigate('/contacts')}
                    className="px-4 py-2 rounded-[5px] border border-[#DCE1EE] text-[#18213D] text-xs font-semibold hover:bg-[#F6F7FC] cursor-pointer"
                  >
                    View Contacts & Merge Tool
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6 bg-[#F6F7FC] p-4 rounded-[6px] border border-[#DCE1EE] text-xs space-y-3">
                <div className="p-3 rounded bg-[#172348] text-white text-center font-bold">
                  Apex Industries Ltd. — Enterprise Tier (৳ 45 Cr Annual Revenue)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-white rounded border border-[#DCE1EE]">
                    <span className="text-[10px] font-bold text-[#28A76A] uppercase">
                      Decision Maker
                    </span>
                    <div className="font-bold text-[#18213D] mt-0.5">Tanvir Hasan</div>
                    <div className="text-[11px] text-[#667085]">Managing Director</div>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-[#DCE1EE]">
                    <span className="text-[10px] font-bold text-[#6558DC] uppercase">
                      Technical Evaluator
                    </span>
                    <div className="font-bold text-[#18213D] mt-0.5">Nusrat Jahan</div>
                    <div className="text-[11px] text-[#667085]">Head of IT</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeFeatureTab === 'mobile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-4">
                <span className="px-2.5 py-1 rounded bg-[#6558DC]/10 text-[#6558DC] text-xs font-bold">
                  Screens D05 & D22–D25
                </span>
                <h3 className="text-xl font-bold text-[#18213D]">
                  My Day Focus Agenda & Interactive Weekly Calendar Grid
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                  Start every morning with a clear view of overdue follow-ups, today's client
                  meetings, and scheduled calls. Click any empty time slot on the weekly calendar
                  grid to book a meeting or log outcomes with smart sales templates.
                </p>
                <div className="pt-2 flex gap-2.5">
                  <button
                    onClick={() => navigate('/my-day')}
                    className="px-4 py-2 rounded-[5px] bg-[#6558DC] text-white text-xs font-bold hover:bg-[#5649CB] cursor-pointer"
                  >
                    Open My Day Agenda →
                  </button>
                  <button
                    onClick={() => navigate('/meetings')}
                    className="px-4 py-2 rounded-[5px] border border-[#DCE1EE] text-[#18213D] text-xs font-semibold hover:bg-[#F6F7FC] cursor-pointer"
                  >
                    Open Weekly Calendar Grid
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-4 rounded-[6px] bg-[#EEF2FF] border border-[#C7D2FE]">
                  <div className="text-2xl font-bold text-[#4F46E5]">10</div>
                  <div className="font-semibold text-[#18213D] mt-1">Active Tasks</div>
                </div>
                <div className="p-4 rounded-[6px] bg-[#EFF6FF] border border-[#BFDBFE]">
                  <div className="text-2xl font-bold text-[#2563EB]">5</div>
                  <div className="font-semibold text-[#18213D] mt-1">Client Meetings</div>
                </div>
                <div className="p-4 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="text-2xl font-bold text-[#DC2626]">3</div>
                  <div className="font-semibold text-[#DC2626] mt-1">Overdue Alerts</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5-STEP END-TO-END WORKFLOW */}
      <section id="workflow" className="py-14 bg-white border-y border-[#DCE1EE] px-4 md:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6558DC]">
              End-to-End Revenue Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#18213D]">
              From Website Inquiry to Signed BDT Contract in 5 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            {[
              {
                step: '01',
                title: 'Capture & Normalize',
                desc: 'Import 10k CSV rows or add leads with automatic +880 phone normalization & duplicate detection.',
                route: '/leads',
              },
              {
                step: '02',
                title: 'Qualify & Score',
                desc: 'Log BANT discovery calls using smart script templates and update lead scores (0–100).',
                route: '/leads/lead-1',
              },
              {
                step: '03',
                title: 'Atomic Conversion',
                desc: 'Convert qualified leads into Contact + Company + Pipeline Deal in one transaction.',
                route: '/leads/lead-1',
              },
              {
                step: '04',
                title: 'Kanban & CPQ Quote',
                desc: 'Advance deals across stages and generate line-item BDT proposals with discount & VAT.',
                route: '/deals/deal-1',
              },
              {
                step: '05',
                title: 'Close Won & Forecast',
                desc: 'Mark deals Won or Lost (with reason), credit team quotas, and audit every change.',
                route: '/reports',
              },
            ].map((w) => (
              <div
                key={w.step}
                onClick={() => navigate(w.route)}
                className="p-4 rounded-[6px] bg-[#F6F7FC] border border-[#DCE1EE] hover:border-[#6558DC] cursor-pointer transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#6558DC] text-white font-bold text-[11px]">
                    Step {w.step}
                  </span>
                  <h3 className="text-sm font-bold text-[#18213D]">{w.title}</h3>
                  <p className="text-[#667085] leading-relaxed">{w.desc}</p>
                </div>
                <span className="text-[#6558DC] font-semibold">Try Step {w.step} →</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-ROLE PERSONA LAUNCHER SECTION */}
      <section id="roles" className="py-16 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6558DC]">
            Role-Based CRM Experience
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#18213D]">
            Test SalesDesk CRM from Any Persona
          </h2>
          <p className="text-xs sm:text-sm text-[#667085]">
            Choose a role below to launch the workspace pre-configured for that persona.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border-2 border-[#6558DC] rounded-[8px] p-6 shadow-md flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#6558DC]/10 text-[#6558DC] text-xs font-bold">
                Primary Persona · D03
              </span>
              <h3 className="text-lg font-bold text-[#18213D]">
                Sales Manager (Farhad Islam)
              </h3>
              <p className="text-xs text-[#667085] leading-relaxed">
                Oversees Team Alpha (8 reps), tracks `৳ 60,00,000` monthly target, reassigns leads,
                monitors the 37-deal pipeline funnel, and sets salesperson quotas.
              </p>
            </div>
            <button
              onClick={() => handleLaunchWithRole('manager', '/dashboard')}
              className="w-full py-2.5 rounded-[5px] bg-[#6558DC] hover:bg-[#5649CB] text-white text-xs font-bold cursor-pointer"
            >
              Launch as Sales Manager →
            </button>
          </div>

          <div className="bg-white border border-[#DCE1EE] rounded-[8px] p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#3B82F6]/10 text-[#2563EB] text-xs font-bold">
                Frontline Rep · D02
              </span>
              <h3 className="text-lg font-bold text-[#18213D]">
                Sales Executive (Mitu Ahmed)
              </h3>
              <p className="text-xs text-[#667085] leading-relaxed">
                Focuses on personal quota (`৳ 12,00,000`), My Day follow-up calls, smart email
                templates, lead qualification, and moving assigned deals across the Kanban board.
              </p>
            </div>
            <button
              onClick={() => handleLaunchWithRole('executive', '/dashboard')}
              className="w-full py-2.5 rounded-[5px] bg-[#172348] hover:bg-[#1E2E5C] text-white text-xs font-bold cursor-pointer"
            >
              Launch as Sales Executive →
            </button>
          </div>

          <div className="bg-white border border-[#DCE1EE] rounded-[8px] p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#28A76A]/10 text-[#28A76A] text-xs font-bold">
                Full Governance · D04
              </span>
              <h3 className="text-lg font-bold text-[#18213D]">
                Administrator (Zahir Ahmed)
              </h3>
              <p className="text-xs text-[#667085] leading-relaxed">
                Manages all 3 teams, custom fields schema, multi-pipeline stages, 10,000-row CSV
                imports, automation rules, immutable audit log, and 30-day trash recovery.
              </p>
            </div>
            <button
              onClick={() => handleLaunchWithRole('admin', '/dashboard')}
              className="w-full py-2.5 rounded-[5px] bg-[#28A76A] hover:bg-[#228e5a] text-white text-xs font-bold cursor-pointer"
            >
              Launch as System Admin →
            </button>
          </div>
        </div>
      </section>

      {/* BDT PRICING SECTION */}
      <section id="pricing" className="py-16 bg-white border-t border-[#DCE1EE] px-4 md:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6558DC]">
              Transparent Local Pricing in BDT (৳)
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#18213D]">
              Plans Built for Growing & Enterprise Sales Organizations
            </h2>
            <div className="inline-flex items-center bg-[#F6F7FC] border border-[#DCE1EE] rounded-[6px] p-1 text-xs font-semibold">
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1.5 rounded-[4px] cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-[#6558DC] text-white'
                    : 'text-[#667085]'
                }`}
              >
                Annual Billing (Save 20%)
              </button>
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 rounded-[4px] cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-[#6558DC] text-white'
                    : 'text-[#667085]'
                }`}
              >
                Monthly Billing
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            {/* Tier 1 */}
            <div className="p-6 rounded-[8px] border border-[#DCE1EE] bg-[#F6F7FC] flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-[#18213D]">Growth Sales Team</h3>
                <div className="text-2xl font-bold text-[#18213D]">
                  {billingCycle === 'annual' ? '৳ 12,500' : '৳ 15,000'}
                  <span className="text-xs font-normal text-[#667085]"> / month</span>
                </div>
                <p className="text-[#667085]">
                  Ideal for emerging B2B sales teams up to 10 representatives.
                </p>
                <ul className="space-y-2 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Up to 10 users & 25,000 leads</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Kanban Deal Pipeline & My Day Tasks</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>+880 Duplicate Detection & CSV Import</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full py-2.5 rounded-[5px] border border-[#DCE1EE] bg-white hover:bg-[#F0F2FA] font-bold text-[#18213D] cursor-pointer"
              >
                Try Growth Workspace
              </button>
            </div>

            {/* Tier 2 */}
            <div className="p-6 rounded-[8px] border-2 border-[#6558DC] bg-white shadow-lg flex flex-col justify-between space-y-6 relative">
              <span className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-[#6558DC] text-white text-[10px] font-bold uppercase">
                Most Popular
              </span>
              <div className="space-y-3">
                <h3 className="text-base font-bold text-[#18213D]">Enterprise Revenue</h3>
                <div className="text-2xl font-bold text-[#6558DC]">
                  {billingCycle === 'annual' ? '৳ 28,000' : '৳ 34,000'}
                  <span className="text-xs font-normal text-[#667085]"> / month</span>
                </div>
                <p className="text-[#667085]">
                  Complete multi-team CRM with CPQ quotations, custom fields, and 7 reports.
                </p>
                <ul className="space-y-2 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Up to 35 users across 3+ Sales Teams</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>CPQ Quotation Builder with VAT & Discount</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Account 360° Buying Committee Org Chart</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>No-Code Custom Fields & Audit Log</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full py-2.5 rounded-[5px] bg-[#6558DC] hover:bg-[#5649CB] font-bold text-white cursor-pointer"
              >
                Launch Enterprise Demo →
              </button>
            </div>

            {/* Tier 3 */}
            <div className="p-6 rounded-[8px] border border-[#DCE1EE] bg-[#F6F7FC] flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-[#18213D]">Corporate Unlimited</h3>
                <div className="text-2xl font-bold text-[#18213D]">
                  {billingCycle === 'annual' ? '৳ 55,000' : '৳ 65,000'}
                  <span className="text-xs font-normal text-[#667085]"> / month</span>
                </div>
                <p className="text-[#667085]">
                  For large Bangladeshi conglomerates requiring 100k+ leads and dedicated SLA.
                </p>
                <ul className="space-y-2 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Unlimited Users & 100,000+ Leads capacity</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>On-Premise or Local Dhaka Cloud Residency</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#28A76A]" />
                    <span>Custom ERP & Database Seed API Sync</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/settings')}
                className="w-full py-2.5 rounded-[5px] border border-[#DCE1EE] bg-white hover:bg-[#F0F2FA] font-bold text-[#18213D] cursor-pointer"
              >
                Inspect DB Schema & Seed
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-14 px-4 md:px-8 max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-[#18213D]">Frequently Asked Questions</h2>
          <p className="text-xs text-[#667085]">
            Architecture, localization, and operational details of SalesDesk CRM.
          </p>
        </div>

        <div className="space-y-2.5">
          {faqs.map((item, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#DCE1EE] rounded-[6px] overflow-hidden"
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-3.5 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-[#18213D] hover:bg-[#F6F7FC] cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#667085] transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs text-[#667085] leading-relaxed border-t border-[#F0F2FA] pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#172348] text-white py-12 px-4 md:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-0.5 h-5">
              <span className="w-1.5 h-2.5 bg-[#6558DC] rounded-xs" />
              <span className="w-1.5 h-3.5 bg-[#818CF8] rounded-xs" />
              <span className="w-1.5 h-5 bg-[#38BDF8] rounded-xs" />
            </div>
            <span className="font-bold text-sm">SalesDesk CRM</span>
            <span className="text-white/50">· Complete Frontend UI/UX System</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-white/75">
            <button onClick={() => navigate('/dashboard')} className="hover:text-white cursor-pointer">
              Dashboard
            </button>
            <button onClick={() => navigate('/leads')} className="hover:text-white cursor-pointer">
              Leads
            </button>
            <button onClick={() => navigate('/deals')} className="hover:text-white cursor-pointer">
              Deals Kanban
            </button>
            <button onClick={() => navigate('/reports')} className="hover:text-white cursor-pointer">
              Reports
            </button>
            <button onClick={() => navigate('/settings')} className="hover:text-white cursor-pointer">
              DB Schema
            </button>
            <button onClick={() => navigate('/login')} className="hover:text-white cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
