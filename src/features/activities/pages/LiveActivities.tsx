import { Link, useSearchParams } from 'react-router-dom';
import { Activity as ActivityIcon } from 'lucide-react';
import { LoadState, useResource } from '../../../app/live/resource';
import { Activity } from '../../../types';

const TYPES = [
  'All',
  'call',
  'meeting',
  'email',
  'note',
  'status_change',
  'deal_stage',
  'conversion',
];

function recordPath(entityType?: string, entityId?: string) {
  if (!entityType || !entityId) return null;
  if (entityType === 'lead') return '/leads/' + encodeURIComponent(entityId);
  if (entityType === 'deal') return '/deals/' + encodeURIComponent(entityId);
  if (entityType === 'contact')
    return '/contacts/' + encodeURIComponent(entityId);
  if (entityType === 'company')
    return '/companies/' + encodeURIComponent(entityId);
  return null;
}

export default function LiveActivities() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || 'All';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const query = new URLSearchParams({
    type,
    page: String(page),
    pageSize: '25',
  });
  const { result, error } = useResource<Activity[]>('/activities?' + query);

  return (
    <>
      <div className="heading">
        <h1>Activity feed</h1>
        <label>
          Filter by type
          <select
            value={type}
            onChange={(e) => setParams({ type: e.target.value, page: '1' })}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All activities' : t.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="panel">
        {!result ? (
          <LoadState error={error} />
        ) : (
          <>
            <div className="panel-header">
              <h2>
                Scoped timeline ({result.meta.total ?? result.data.length})
              </h2>
              <ActivityIcon size={16} aria-hidden="true" />
            </div>
            {!result.data.length ? (
              <p className="subtle">No activities match this filter.</p>
            ) : (
              <ul className="rows">
                {result.data.map((act) => {
                  const href = recordPath(
                    act.relatedRecord?.type,
                    act.relatedRecord?.id,
                  );
                  return (
                    <li key={act.id}>
                      <div>
                        <div className="actions" style={{ gap: 8 }}>
                          <span className="pill info">
                            {act.type.replace(/_/g, ' ')}
                          </span>
                          <strong>{act.title}</strong>
                        </div>
                        <p>{act.description}</p>
                        {href && act.relatedRecord && (
                          <p>
                            <Link to={href}>
                              Open {act.relatedRecord.type}
                              {act.relatedRecord.title
                                ? `: ${act.relatedRecord.title}`
                                : ''}{' '}
                              →
                            </Link>
                          </p>
                        )}
                      </div>
                      <span className="subtle">
                        {act.actorName} ·{' '}
                        {new Date(act.timestamp).toLocaleString('en-GB', {
                          timeZone: 'Asia/Dhaka',
                        })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="pager">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setParams({ type, page: String(page - 1) })}
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                type="button"
                disabled={page >= (result.meta.totalPages || 1)}
                onClick={() => setParams({ type, page: String(page + 1) })}
              >
                Next
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
