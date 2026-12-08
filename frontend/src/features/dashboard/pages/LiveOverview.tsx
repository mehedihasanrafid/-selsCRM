import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  Trophy,
  Users,
  AlertCircle,
  Target,
  BarChart3,
} from 'lucide-react';
import { LoadState, useResource } from '../../../app/live/resource';
import {
  FunnelChartSVG,
  LeadSourceDonutSVG,
  StageBarChartSVG,
} from '../../../shared/charts';
import { formatBDT } from '../../../shared/utils/formatters';
import { Lead } from '../../../types';

interface Overview {
  range: { start: string; end: string };
  newLeads: number;
  wonCount: number;
  wonValueDecimal: string;
  openDeals: number;
  unknownOpenValues: number;
  openValueDecimal: string;
  overdueTasks: number;
  targetPercent: number | null;
  targetAvailable: boolean;
  sourceSegments: { label: string; count: number }[];
  recentLeads: Lead[];
  funnelStages: {
    stageId: string;
    name?: string;
    label?: string;
    count: number;
    valueDecimal: string;
  }[];
}

interface ReportsBundle {
  salesPipelineReport: {
    pipelineId: string;
    pipelineName: string;
    stages: { stageId: string; name: string; count: number; value: number }[];
  };
  leadConversionReport: {
    totalLeads: number;
    convertedLeads: number;
    conversionRatePct: number | null;
  };
  salesByRepReport: {
    reps: {
      id: string;
      name: string;
      role: string;
      teamName: string;
      wonDeals: number;
      wonValue: number;
    }[];
  };
  salesByTeamReport: {
    teams: {
      id: string;
      name: string;
      membersCount: number;
      wonDeals: number;
      wonValue: number;
    }[];
  };
  leadSourceReport: {
    sources: { source: string; count: number; color: string }[];
  };
  lostDealsReport: {
    reasons: { reason: string; count: number; lostValue: number }[];
  };
  activitySummaryReport: {
    activities: { type: string; count: number }[];
  };
}

const STAGE_COLORS = [
  '#6558DC',
  '#3B82F6',
  '#0EA5E9',
  '#14B8A6',
  '#28A76A',
  '#DB5867',
];

const SOURCE_COLORS = [
  '#6558DC',
  '#3B82F6',
  '#14B8A6',
  '#E3A02B',
  '#DB5867',
  '#8B5CF6',
  '#0EA5E9',
];

function taka(decimal: string) {
  const [whole, fraction] = decimal.split('.');
  return '৳ ' + BigInt(whole).toLocaleString('en-BD') + '.' + (fraction || '00');
}

function ReportAnalytics() {
  const { result, error } = useResource<ReportsBundle>('/reports');
  if (!result) return <LoadState error={error} />;
  const r = result.data;
  const totalSources = r.leadSourceReport.sources.reduce(
    (sum, s) => sum + s.count,
    0,
  );
  const donutSegments = r.leadSourceReport.sources.map((s, idx) => ({
    label: s.source,
    count: s.count,
    percent: totalSources > 0 ? (s.count / totalSources) * 100 : 0,
    color: s.color || SOURCE_COLORS[idx % SOURCE_COLORS.length],
  }));
  const stageBars = r.salesPipelineReport.stages.map((s, idx) => ({
    label: s.name,
    count: s.count,
    value: s.value,
    color: STAGE_COLORS[idx % STAGE_COLORS.length],
  }));

  return (
    <>
      <div className="columns">
        <section className="panel">
          <div className="panel-header">
            <h2>Pipeline stages · {r.salesPipelineReport.pipelineName}</h2>
            <Link to="/deals">Open pipeline →</Link>
          </div>
          {stageBars.length ? (
            <StageBarChartSVG bars={stageBars} />
          ) : (
            <p className="subtle">No stages configured.</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Lead sources & conversion</h2>
            <span className="pill info">
              {r.leadConversionReport.conversionRatePct !== null
                ? `${r.leadConversionReport.conversionRatePct}% converted`
                : 'No leads'}
            </span>
          </div>
          {donutSegments.length ? (
            <LeadSourceDonutSVG
              segments={donutSegments}
              totalLeads={totalSources}
            />
          ) : (
            <p className="subtle">No lead source data yet.</p>
          )}
          <p className="subtle">
            {r.leadConversionReport.convertedLeads} of{' '}
            {r.leadConversionReport.totalLeads} active leads converted to
            opportunities.
          </p>
        </section>
      </div>

      <div className="columns">
        <section className="panel">
          <h2>Sales by representative</h2>
          {r.salesByRepReport.reps.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Representative</th>
                    <th>Team</th>
                    <th>Won deals</th>
                    <th>Booked value</th>
                  </tr>
                </thead>
                <tbody>
                  {r.salesByRepReport.reps.map((rep) => (
                    <tr key={rep.id}>
                      <td>
                        <strong>{rep.name}</strong>
                      </td>
                      <td>{rep.teamName}</td>
                      <td>{rep.wonDeals}</td>
                      <td>{formatBDT(rep.wonValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="subtle">No representative data in your scope.</p>
          )}
        </section>

        <section className="panel">
          <h2>Sales by team</h2>
          {r.salesByTeamReport.teams.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>Members</th>
                    <th>Won deals</th>
                    <th>Booked value</th>
                  </tr>
                </thead>
                <tbody>
                  {r.salesByTeamReport.teams.map((team) => (
                    <tr key={team.id}>
                      <td>
                        <strong>{team.name}</strong>
                      </td>
                      <td>{team.membersCount}</td>
                      <td>{team.wonDeals}</td>
                      <td>{formatBDT(team.wonValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="subtle">No team data in your scope.</p>
          )}
        </section>
      </div>

      <div className="columns">
        <section className="panel">
          <h2>Lost deal reasons</h2>
          {r.lostDealsReport.reasons.length ? (
            <ul className="rows">
              {r.lostDealsReport.reasons.map((item) => (
                <li key={item.reason}>
                  <div>
                    <strong>{item.reason}</strong>
                    <p>{item.count} lost deals</p>
                  </div>
                  <span className="pill danger">
                    {formatBDT(item.lostValue)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="subtle">No lost deals recorded in scope.</p>
          )}
        </section>

        <section className="panel">
          <h2>Activity summary</h2>
          {r.activitySummaryReport.activities.length ? (
            <ul className="rows">
              {r.activitySummaryReport.activities.map((a) => (
                <li key={a.type}>
                  <strong style={{ textTransform: 'capitalize' }}>
                    {a.type.replace(/_/g, ' ')}
                  </strong>
                  <span className="pill">{a.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="subtle">No activities logged yet.</p>
          )}
        </section>
      </div>
    </>
  );
}

export default function LiveOverview({ report = false }: { report?: boolean }) {
  const navigate = useNavigate();
  const [params, set] = useSearchParams();
  const period = params.get('period') || 'month';
  const { result, error } = useResource<Overview>(
    '/dashboard?period=' + encodeURIComponent(period),
  );
  const d = result?.data;

  const funnelItems =
    d?.funnelStages.map((s, idx) => ({
      name: s.label || s.name || `Stage ${idx + 1}`,
      count: s.count,
      value: Number(s.valueDecimal || 0),
      color: STAGE_COLORS[idx % STAGE_COLORS.length],
    })) || [];

  const totalPeriodSources =
    d?.sourceSegments.reduce((sum, s) => sum + s.count, 0) || 0;
  const periodDonut =
    d?.sourceSegments.map((s, idx) => ({
      label: s.label,
      count: s.count,
      percent: totalPeriodSources > 0 ? (s.count / totalPeriodSources) * 100 : 0,
      color: SOURCE_COLORS[idx % SOURCE_COLORS.length],
    })) || [];

  return (
    <>
      <div className="heading">
        <div>
          <h1>{report ? 'Sales reports & analytics' : 'Sales overview'}</h1>
          {d && (
            <p className="subtle" style={{ marginTop: -12 }}>
              {d.range.start} – {d.range.end} · Asia/Dhaka
            </p>
          )}
        </div>
        <label>
          Reporting period
          <select
            value={period}
            onChange={(e) => set({ period: e.target.value })}
          >
            <option value="month">This month</option>
            <option value="lastMonth">Last month</option>
            <option value="quarter">This quarter</option>
          </select>
        </label>
      </div>
      {!d ? (
        <LoadState error={error} />
      ) : (
        <>
          <div className="metrics">
            {[
              {
                label: 'New leads',
                value: String(d.newLeads),
                note: 'Created in period',
                icon: Users,
              },
              {
                label: 'Booked value',
                value: taka(d.wonValueDecimal),
                note: d.wonCount + ' won in period',
                icon: Trophy,
              },
              {
                label: 'Open pipeline',
                value: taka(d.openValueDecimal),
                note:
                  d.openDeals +
                  ' open · ' +
                  d.unknownOpenValues +
                  ' unvalued',
                icon: TrendingUp,
              },
              {
                label: 'Overdue tasks',
                value: String(d.overdueTasks),
                note: 'Unfinished now',
                icon: AlertCircle,
              },
            ].map(({ label, value, note, icon: Icon }) => (
              <section className="panel metric" key={label}>
                <div className="metric-top">
                  <h2 style={{ marginBottom: 0 }}>{label}</h2>
                  <span className="metric-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                </div>
                <strong>{value}</strong>
                <span>{note}</span>
              </section>
            ))}
          </div>

          {report ? (
            <>
              <ReportAnalytics />
              <section className="panel">
                <div className="panel-header">
                  <h2>New leads by source ({period})</h2>
                  <BarChart3 size={16} aria-hidden="true" />
                </div>
                {d.sourceSegments.length ? (
                  <ul className="rows">
                    {d.sourceSegments.map((s) => (
                      <li key={s.label}>
                        <span>{s.label}</span>
                        <Link
                          to={
                            '/leads?source=' +
                            encodeURIComponent(s.label) +
                            '&datePreset=' +
                            period
                          }
                        >
                          {s.count} leads
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="subtle">No leads captured this period.</p>
                )}
              </section>
            </>
          ) : (
            <>
              <div className="columns">
                <section className="panel">
                  <div className="panel-header">
                    <h2>Open pipeline funnel</h2>
                    <Link to="/deals">Open deals board →</Link>
                  </div>
                  {funnelItems.length ? (
                    <FunnelChartSVG
                      stages={funnelItems}
                      totalCount={d.openDeals}
                      totalValue={Number(d.openValueDecimal || 0)}
                      onStageClick={() => navigate('/deals')}
                    />
                  ) : (
                    <p className="subtle">No configured open stages.</p>
                  )}
                </section>

                <section className="panel">
                  <div className="panel-header">
                    <h2>Lead sources in period</h2>
                    <Link to="/reports">Full reports →</Link>
                  </div>
                  {periodDonut.length ? (
                    <LeadSourceDonutSVG
                      segments={periodDonut}
                      totalLeads={totalPeriodSources}
                    />
                  ) : (
                    <p className="subtle">No new leads captured this period.</p>
                  )}
                </section>
              </div>

              <div className="columns">
                <section className="panel">
                  <div className="panel-header">
                    <h2>Follow-ups and targets</h2>
                    <Target size={16} aria-hidden="true" />
                  </div>
                  <p>
                    <Link to="/my-day">{d.overdueTasks} overdue tasks →</Link>
                  </p>
                  <p>
                    Target attainment{' '}
                    <strong>
                      {d.targetAvailable ? d.targetPercent + '%' : 'N/A'}
                    </strong>
                  </p>
                  <p style={{ marginTop: 12 }}>
                    <Link to="/activities">View activity feed →</Link>
                  </p>
                </section>

                <section className="panel">
                  <div className="panel-header">
                    <h2>Recent leads</h2>
                    <Link to="/leads">All leads →</Link>
                  </div>
                  {d.recentLeads.length ? (
                    <ul className="rows">
                      {d.recentLeads.map((l) => (
                        <li key={l.id}>
                          <div>
                            <Link to={'/leads/' + l.id}>{l.name}</Link>
                            <p>{l.company}</p>
                          </div>
                          <span className="status">{l.status}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="subtle">No new leads in this period.</p>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
