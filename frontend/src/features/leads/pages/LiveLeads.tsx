import LiveTimeline from '../../activities/components/LiveTimeline';
import LiveAttachments from '../../activities/components/LiveAttachments';
import { ListActions } from '../components/LiveListActions';
import { FormEvent, useEffect, useState } from 'react';
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { apiRequest, ApiClientError } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { CustomField, Lead, User } from '../../../types';
import { CustomFieldsFormSection } from '../../../shared/ui/CustomFieldsFormSection';
import { Select, TextInput } from '../../../shared/ui/Input';
import { LEAD_SOURCES, LEAD_STATUSES } from '../model/leadFilters';
import { emitNotificationsChanged } from '../../notifications/components/LiveNotificationBell';

type LiveLead = Lead & {
  convertedDealId?: string;
  convertedContactId?: string;
  convertedCompanyId?: string;
};
const reasons = ['Price', 'Competitor', 'No Budget', 'No Response', 'Other'];

function LeadList({ user }: { user: User }) {
  const [revision, refresh] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [filters, setFilters] = useSearchParams();
  const search = filters.get('search') || '';
  const [query, setQuery] = useState(search);
  const navigate = useNavigate();
  useEffect(() => setQuery(search), [search]);
  useEffect(() => {
    if (query === search) return;
    const timer = setTimeout(() => update('search', query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query, search, filters]);
  function update(key: string, value: string) {
    const next = new URLSearchParams(filters);
    next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setFilters(next, { replace: key === 'search' });
  }
  const params = new URLSearchParams(filters);
  params.set('pageSize', '25');
  const viewKey = params.toString();
  useEffect(() => setSelected([]), [viewKey]);
  const { result, error } = useResource<Lead[]>('/leads?' + params, revision);
  const owners = useResource<User[]>('/lookups/assignees');
  const page = result?.meta.page || 1;
  const pages = result?.meta.totalPages || 0;
  const suffix = filters.size ? '?' + filters : '';
  return (
    <>
      <div className="heading">
        <h1>Leads</h1>
        <Link className="primary" to={'/leads/new' + suffix}>
          Create lead
        </Link>
      </div>
      <section className="panel">
        <div className="filters">
          <label>
            Search leads
            <input
              type="search"
              value={query}
              placeholder="Name, company, phone or email"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {(
            [
              ['status', 'Status', LEAD_STATUSES],
              ['source', 'Source', LEAD_SOURCES],
              ['sort', 'Sort', ['newest', 'name', 'score', 'budget']],
            ] as const
          ).map(([key, label, options]) => (
            <label key={key}>
              {label}
              <select
                value={filters.get(key) || (key === 'sort' ? 'newest' : '')}
                onChange={(e) => update(key, e.target.value)}
              >
                {key !== 'sort' && <option value="">All</option>}
                {options.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Owner
            <select
              value={filters.get('owner') || ''}
              onChange={(e) => update('owner', e.target.value)}
            >
              <option value="">All owners</option>
              {owners.result?.data.map((u) => (
                <option value={u.id} key={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Created
            <select
              value={filters.get('datePreset') || ''}
              onChange={(e) => update('datePreset', e.target.value)}
            >
              <option value="">Any time</option>
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="lastMonth">Last month</option>
              <option value="quarter">This quarter</option>
            </select>
          </label>
          <button
            onClick={() => {
              setQuery('');
              navigate('/leads');
            }}
          >
            Reset
          </button>
        </div>
        {owners.error && <p role="alert">{owners.error}</p>}
        {!result ? (
          <LoadState error={error} />
        ) : (
          <>
            <ListActions
              user={user}
              filters={filters}
              apply={setFilters}
              owners={owners.result?.data || []}
              selection={result.data.filter((l) => selected.includes(l.id))}
              refresh={() => {
                setSelected([]);
                refresh((n) => n + 1);
              }}
            />
            <p className="subtle" role="status">
              {result.meta.total.toLocaleString()} matching leads
            </p>
            {result.data.length ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {user.role !== 'executive' && <th>Select</th>}
                      {['Lead', 'Company', 'Status', 'Source', 'Owner'].map(
                        (h) => (
                          <th key={h}>{h}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.map((l) => (
                      <tr key={l.id}>
                        {user.role !== 'executive' && (
                          <td>
                            <input
                              type="checkbox"
                              aria-label={'Select ' + l.name}
                              checked={selected.includes(l.id)}
                              onChange={(e) =>
                                setSelected(
                                  e.target.checked
                                    ? [...selected, l.id]
                                    : selected.filter((id) => id !== l.id),
                                )
                              }
                            />
                          </td>
                        )}
                        <td>
                          <Link to={'/leads/' + l.id + suffix}>{l.name}</Link>
                        </td>
                        <td>{l.company}</td>
                        <td>
                          <span className="status">{l.status}</span>
                        </td>
                        <td>{l.source}</td>
                        <td>{l.ownerName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No leads match this view.</p>
            )}
            <div className="pager">
              <button
                disabled={page <= 1}
                onClick={() => update('page', String(page - 1))}
              >
                Previous
              </button>
              <span>{pages ? 'Page ' + page + ' of ' + pages : '0 pages'}</span>
              <button
                disabled={page >= pages}
                onClick={() => update('page', String(page + 1))}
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

function Editor({ user, lead }: { user: User; lead?: LiveLead }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const fields = useResource<CustomField[]>('/custom-fields?entityType=lead');
  const owners = useResource<User[]>('/lookups/assignees');
  const [custom, setCustom] = useState(lead?.customFields || {});
  const [status, setStatus] = useState(lead?.status || 'New');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const body = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      customFields: custom,
      version: lead?.version,
    };
    setSaving(true);
    setError('');
    setErrors({});
    try {
      const { data } = await apiRequest<Lead>(
        lead ? '/leads/' + lead.id : '/leads',
        { method: lead ? 'PATCH' : 'POST', body },
      );
      emitNotificationsChanged();
      navigate('/leads/' + data.id + search, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiClientError) setErrors(e.fieldErrors);
    } finally {
      setSaving(false);
    }
  }
  const back = '/leads' + (lead ? '/' + lead.id : '') + search;
  if (!fields.result || !owners.result)
    return <LoadState error={fields.error || owners.error} />;
  return (
    <>
      <Link to={back}>← {lead ? lead.name : 'Leads'}</Link>
      <h1>{lead ? 'Edit lead' : 'Create lead'}</h1>
      <form className="panel editor" onSubmit={submit}>
        <fieldset disabled={saving}>
          <div className="form-grid">
            {(['name', 'company', 'phone', 'email'] as const).map((key) => (
              <TextInput
                key={key}
                name={key}
                label={
                  {
                    name: 'Full name',
                    company: 'Company',
                    phone: 'Phone',
                    email: 'Email',
                  }[key]
                }
                type={
                  key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'
                }
                required={key !== 'email'}
                defaultValue={lead?.[key]}
                error={errors[key]}
              />
            ))}
            <Select
              label="Source"
              name="source"
              defaultValue={lead?.source || ''}
              required
            >
              <option value="">Choose source</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Select
              label="Owner"
              name="ownerId"
              defaultValue={lead?.ownerId || user.id}
            >
              {lead &&
                !owners.result.data.some((u) => u.id === lead.ownerId) && (
                  <option value={lead.ownerId}>{lead.ownerName}</option>
                )}
              {owners.result.data.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Select
              label="Status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Lead['status'])}
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            {status === 'Unqualified' && (
              <Select
                required
                label="Reason"
                name="unqualifiedReason"
                defaultValue={lead?.unqualifiedReason || ''}
              >
                <option value="">Choose reason</option>
                {reasons.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            )}
          </div>
          <label>
            Notes
            <textarea name="notes" defaultValue={lead?.notes} />
          </label>
          <CustomFieldsFormSection
            entityType="lead"
            fields={fields.result.data}
            values={custom}
            onChange={(k, v) => setCustom({ ...custom, [k]: v })}
            errors={errors}
          />
          {error && (
            <p className="problem" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="primary">
              {saving ? 'Saving…' : 'Save lead'}
            </button>
            <Link to={back}>Cancel</Link>
          </div>
        </fieldset>
      </form>
    </>
  );
}

function Detail({ user, edit = false }: { user: User; edit?: boolean }) {
  const { id } = useParams();
  const { search } = useLocation();
  const [revision, refresh] = useState(0);
  const { result, error } = useResource<LiveLead>(
    '/leads/' + encodeURIComponent(id!),
    revision,
  );
  const [saving, busy] = useState(false);
  const [failure, fail] = useState('');
  if (!result) return <LoadState error={error} />;
  const lead = result.data;
  if (edit) return <Editor key={lead.id} user={user} lead={lead} />;
  async function convert(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const fields = new FormData(e.currentTarget);
    busy(true);
    fail('');
    try {
      await apiRequest('/leads/' + lead.id + '/convert', {
        method: 'POST',
        body: {
          version: lead.version,
          createDeal: fields.has('deal'),
          dealValue: fields.get('value'),
          expectedClose: fields.get('expectedClose'),
        },
      });
      refresh((n) => n + 1);
      emitNotificationsChanged();
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <Link to={'/leads' + search}>← Leads</Link>
      <div className="heading">
        <div>
          <h1>{lead.name}</h1>
          <p>
            {lead.company} · {lead.ownerName}
          </p>
        </div>
        <Link className="primary" to={'edit' + search}>
          Edit lead
        </Link>
      </div>
      <section className="panel">
        <h2>Lead details</h2>
        <dl>
          {Object.entries({
            Status: lead.status,
            Source: lead.source,
            Phone: lead.phone,
            Email: lead.email,
            Notes: lead.notes,
            ...lead.customFields,
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v === undefined || v === '' ? '—' : String(v)}</dd>
            </div>
          ))}
        </dl>
      </section>
      {lead.convertedAt ? (
        <section className="panel">
          <h2>Converted records</h2>
          <div className="actions">
            {[
              ['Contact', 'contacts', lead.convertedContactId],
              ['Company', 'companies', lead.convertedCompanyId],
              ['Opportunity', 'deals', lead.convertedDealId],
            ].map(
              ([label, kind, key]) =>
                key && (
                  <Link key={kind} to={'/' + kind + '/' + key}>
                    {label}
                  </Link>
                ),
            )}
          </div>
        </section>
      ) : (
        lead.status === 'Qualified' && (
          <section className="panel">
            <h2>Convert qualified lead</h2>
            <form onSubmit={convert}>
              <p>Create a contact and company from this lead.</p>
              <OpportunityFields />
              <button className="primary" disabled={saving}>
                {saving ? 'Converting…' : 'Confirm conversion'}
              </button>
              {failure && <p role="alert">{failure}</p>}
            </form>
          </section>
        )
      )}
      <LiveAttachments entityType="lead" entityId={lead.id} />
      <LiveTimeline type="lead" id={lead.id} />
    </>
  );
}
function OpportunityFields() {
  const [enabled, toggle] = useState(false);
  return (
    <>
      <label className="check">
        <input
          type="checkbox"
          name="deal"
          checked={enabled}
          onChange={(e) => toggle(e.target.checked)}
        />
        Create an opportunity
      </label>
      {enabled && (
        <div className="form-grid">
          <label>
            Opportunity value (BDT)
            <input name="value" type="number" step="0.01" min="0" />
          </label>
          <label>
            Expected close
            <input name="expectedClose" type="date" />
          </label>
        </div>
      )}
    </>
  );
}
export default function LiveLeads({ user }: { user: User }) {
  return (
    <Routes>
      <Route index element={<LeadList user={user} />} />
      <Route path="new" element={<Editor user={user} />} />
      <Route path=":id" element={<Detail key="detail" user={user} />} />
      <Route path=":id/edit" element={<Detail key="edit" user={user} edit />} />
      <Route path="*" element={<h1>Lead page unavailable</h1>} />
    </Routes>
  );
}
