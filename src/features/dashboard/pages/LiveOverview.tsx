import { Link, useSearchParams } from 'react-router-dom';
import { LoadState, useResource } from '../../../app/live/resource';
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

function taka(decimal: string) {
  const [whole, fraction] = decimal.split('.');
  return '৳ ' + BigInt(whole).toLocaleString('en-BD') + '.' + fraction;
}
export default function LiveOverview({ report = false }: { report?: boolean }) {
  const [params, set] = useSearchParams();
  const period = params.get('period') || 'month';
  const { result, error } = useResource<Overview>(
    '/dashboard?period=' + encodeURIComponent(period),
  );
  const d = result?.data;
  return (
    <>
      <div className="heading">
        <h1>{report ? 'Sales report' : 'Sales overview'}</h1>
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
          <p className="subtle">
            {d.range.start} – {d.range.end} · Asia/Dhaka
          </p>
          <div className="metrics">
            {[
              ['New leads', d.newLeads, 'Created in period'],
              [
                'Booked value',
                taka(d.wonValueDecimal),
                d.wonCount + ' won in period',
              ],
              [
                'Open pipeline',
                taka(d.openValueDecimal),
                d.openDeals + ' open · ' + d.unknownOpenValues + ' unvalued',
              ],
              ['Overdue tasks', d.overdueTasks, 'Unfinished now'],
            ].map(([label, value, note]) => (
              <section className="panel metric" key={label}>
                <h2>{label}</h2>
                <strong>{value}</strong>
                <span>{note}</span>
              </section>
            ))}
          </div>
          <div className="columns">
            <section className="panel">
              <h2>Open pipeline by stage</h2>
              {d.funnelStages.length ? (
                <ul className="rows">
                  {d.funnelStages.map((s, i) => (
                    <li key={s.stageId || i}>
                      <span>{s.label || s.name}</span>
                      <span className="stage-count">
                        <meter
                          min={0}
                          max={Math.max(
                            1,
                            ...d.funnelStages.map((stage) => stage.count),
                          )}
                          value={s.count}
                          aria-label={(s.name || 'Stage') + ' deal count'}
                        />
                        {s.count} deals
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No configured open stages.</p>
              )}
              <Link to="/deals">View deals →</Link>
            </section>
            <section className="panel">
              <h2>Follow-ups and targets</h2>
              <p>
                <Link to="/my-day">{d.overdueTasks} overdue tasks →</Link>
              </p>
              <p>
                Target attainment{' '}
                <strong>
                  {d.targetAvailable ? d.targetPercent + '%' : 'N/A'}
                </strong>
              </p>
            </section>
          </div>
          {report ? (
            <section className="panel">
              <h2>New leads by source</h2>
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
                <p>No leads captured this period.</p>
              )}
              <p>Historical forecast accuracy is unavailable.</p>
            </section>
          ) : (
            <section className="panel">
              <h2>Recent leads</h2>
              {d.recentLeads.length ? (
                <ul className="rows">
                  {d.recentLeads.map((l) => (
                    <li key={l.id}>
                      <Link to={'/leads/' + l.id}>{l.name}</Link>
                      <span>{l.company}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No new leads in this period.</p>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
