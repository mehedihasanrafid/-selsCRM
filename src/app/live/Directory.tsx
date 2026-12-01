import { CustomerEditor } from '../../features/contacts/CustomerEditor';
import LiveTimeline from '../../features/activities/components/LiveTimeline';
import { FormEvent, useState } from 'react';
import {
  Link,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { apiRequest } from '../../services/api/apiClient';
import { Deal, Pipeline, User } from '../../types';
import { errorMessage, LoadState, useResource } from './resource';

type Kind = 'contacts' | 'companies' | 'deals';
interface Entry {
  id: string;
  name?: string;
  title?: string;
  companyName?: string;
  companyId?: string;
  designation?: string;
  address?: string;
  website?: string;
  contactsCount?: number;
  dealsCount?: number;
  industry?: string;
  phone?: string;
  email?: string;
  ownerName: string;
  valueDecimal?: string;
  notes?: string;
}
const names = { contacts: 'Contacts', companies: 'Companies', deals: 'Deals' };

function Listing({ kind }: { kind: Kind }) {
  const [params, set] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const search = params.get('search') || '';
  const companyId = params.get('companyId') || '';
  const filter: Record<string, string> = companyId ? { companyId } : {};
  const query = new URLSearchParams({
    ...filter,
    search,
    pageSize: '25',
    page: String(page),
  });
  const { result, error } = useResource<Entry[]>('/' + kind + '?' + query);
  return (
    <>
      <div className="heading">
        <h1>{names[kind]}</h1>
        {kind !== 'deals' && (
          <Link className="primary button" to={'new?' + params}>
            Create {kind === 'contacts' ? 'contact' : 'company'}
          </Link>
        )}
      </div>
      {companyId && (
        <p>
          <Link to={'/companies/' + encodeURIComponent(companyId)}>
            ← Company details
          </Link>
        </p>
      )}
      <section className="panel">
        <form
          className="actions"
          onSubmit={(e) => {
            e.preventDefault();
            set({
              ...filter,
              search: String(new FormData(e.currentTarget).get('q') || ''),
            });
          }}
        >
          <label>
            Search {kind}
            <input name="q" type="search" defaultValue={search} key={search} />
          </label>
          <button>Search</button>
        </form>
        {!result ? (
          <LoadState error={error} />
        ) : (
          <>
            <p className="subtle">{result.meta.total} records</p>
            {!result.data.length && <p>No matching records.</p>}
            <ul className="rows">
              {result.data.map((r) => (
                <li key={r.id}>
                  <div>
                    <Link to={r.id + '?' + params}>{r.title || r.name}</Link>
                    <p>{r.companyName || r.industry}</p>
                  </div>
                  <span>
                    {r.valueDecimal && '৳ ' + r.valueDecimal + ' · '}
                    {r.ownerName}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pager">
              <button
                disabled={page <= 1}
                onClick={() =>
                  set({ ...filter, search, page: String(page - 1) })
                }
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                disabled={page >= result.meta.totalPages}
                onClick={() =>
                  set({ ...filter, search, page: String(page + 1) })
                }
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

function Transition({
  deal,
  user,
  refresh,
}: {
  deal: Deal;
  user: User;
  refresh: () => void;
}) {
  const { result, error } = useResource<Pipeline[]>('/pipelines');
  const [stage, setStage] = useState(deal.stageId);
  const [saving, busy] = useState(false);
  const [failure, fail] = useState('');
  if (!result) return <LoadState error={error} />;
  const pipeline = result.data.find((p) => p.id === deal.pipelineId);
  const current = pipeline?.stages.find((s) => s.id === deal.stageId);
  const target = pipeline?.stages.find((s) => s.id === stage);
  const reopening = Boolean(
    (current?.isWon || current?.isLost) &&
    target &&
    !target.isWon &&
    !target.isLost,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    fail('');
    try {
      await apiRequest('/deals/' + deal.id, {
        method: 'PATCH',
        body: {
          ...Object.fromEntries(new FormData(e.currentTarget)),
          version: deal.version,
        },
      });
      refresh();
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <section className="panel">
      <h2>{pipeline?.name || 'Deal stage'}</h2>
      <p>Current stage · {current?.name || 'Unavailable'}</p>
      {pipeline &&
        (!(current?.isLost || current?.isWon) || user.role === 'admin') && (
          <form onSubmit={submit}>
            <div className="filters">
              <label>
                Move to stage
                <select
                  name="stageId"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                >
                  {pipeline.stages.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              {reopening && (
                <label>
                  Reason for reopening
                  <input name="reopenReason" required maxLength={191} />
                </label>
              )}
              {target?.isLost && (
                <label>
                  Loss reason
                  <select name="lossReason" required defaultValue="">
                    <option value="">Choose reason</option>
                    {[
                      'Price',
                      'Competitor',
                      'No Budget',
                      'No Response',
                      'Other',
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
              {target?.isWon && (
                <label>
                  Final value (BDT)
                  <input
                    type="number"
                    name="value"
                    step=".01"
                    min="0"
                    required
                    defaultValue={deal.valueDecimal}
                  />
                </label>
              )}
              <button
                className="primary"
                disabled={saving || stage === deal.stageId}
              >
                {saving
                  ? 'Saving…'
                  : reopening
                    ? 'Reopen deal'
                    : target?.isLost || target?.isWon
                      ? 'Confirm close'
                      : 'Move deal'}
              </button>
            </div>
            {failure && <p role="alert">{failure}</p>}
          </form>
        )}
    </section>
  );
}

function Record({ kind, user }: { kind: Kind; user: User }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [revision, refresh] = useState(0);
  const { result, error } = useResource<Entry & Partial<Deal>>(
    '/' + kind + '/' + encodeURIComponent(id!),
    revision,
  );
  if (!result) return <LoadState error={error} />;
  const r = result.data;
  return (
    <>
      <Link to={'/' + kind + '?' + params}>← {names[kind]}</Link>
      <div className="heading">
        <h1>{r.name || r.title}</h1>
        {kind !== 'deals' && (
          <Link className="button" to={'edit?' + params}>
            Edit {kind === 'contacts' ? 'contact' : 'company'}
          </Link>
        )}
      </div>
      <section className="panel">
        <h2>Record details</h2>
        <dl>
          {Object.entries({
            Owner: r.ownerName,
            Company: r.companyName,
            Industry: r.industry,
            Address: r.address,
            Website: r.website,
            'Job title': r.designation,
            Phone: r.phone,
            Email: r.email,
            'Value (BDT)': r.valueDecimal,
            'Expected close': r.expectedClose,
            'Closed at': r.closedAt,
            Notes: r.notes,
          })
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
      </section>
      {kind === 'contacts' && r.companyId && (
        <p>
          <Link to={'/companies/' + encodeURIComponent(r.companyId)}>
            View company
          </Link>
        </p>
      )}
      {kind === 'companies' && (
        <section className="panel">
          <h2>Related records</h2>
          <div className="actions">
            <Link to={'/contacts?companyId=' + encodeURIComponent(r.id)}>
              {r.contactsCount} {r.contactsCount === 1 ? 'contact' : 'contacts'}
            </Link>
            <Link to={'/deals?companyId=' + encodeURIComponent(r.id)}>
              {r.dealsCount} {r.dealsCount === 1 ? 'deal' : 'deals'}
            </Link>
            <Link to={'/contacts/new?companyId=' + encodeURIComponent(r.id)}>
              Add contact
            </Link>
          </div>
        </section>
      )}
      {kind === 'deals' && (
        <>
          <Transition
            deal={r as Deal}
            key={r.version}
            user={user}
            refresh={() => refresh((n) => n + 1)}
          />
          <section className="panel">
            <h2>Stage history</h2>
            <ul className="rows">
              {r.stageHistory?.map((s, i) => (
                <li key={i}>
                  <div>
                    <strong>{s.stageName}</strong>
                    {s.reason && <p>{s.reason}</p>}
                  </div>
                  <span>
                    {new Date(s.changedAt).toLocaleString('en-GB', {
                      timeZone: 'Asia/Dhaka',
                    })}{' '}
                    · {s.changedBy}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <LiveTimeline
        type={
          kind === 'deals'
            ? 'deal'
            : kind === 'companies'
              ? 'company'
              : 'contact'
        }
        id={r.id}
      />
    </>
  );
}
export default function Directory({ kind, user }: { kind: Kind; user: User }) {
  return (
    <Routes>
      <Route index element={<Listing kind={kind} />} />
      {kind !== 'deals' && (
        <>
          <Route path="new" element={<CustomerEditor kind={kind} />} />
          <Route path=":id/edit" element={<CustomerEditor kind={kind} />} />
        </>
      )}
      <Route path=":id" element={<Record kind={kind} user={user} />} />
    </Routes>
  );
}
