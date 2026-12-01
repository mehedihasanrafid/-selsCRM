import { CustomerEditor } from '../../features/contacts/CustomerEditor';
import LiveTimeline from '../../features/activities/components/LiveTimeline';
import LiveAttachments from '../../features/activities/components/LiveAttachments';
import { CompanyOrgChart } from '../../features/companies/components/CompanyOrgChart';
import { ContactMergeModal } from '../../features/contacts/components/ContactMergeModal';
import { useState } from 'react';
import {
  Link,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { GitMerge } from 'lucide-react';
import { apiRequest } from '../../services/api/apiClient';
import { Company, Contact, User } from '../../types';
import { errorMessage, LoadState, useResource } from './resource';

type Kind = 'contacts' | 'companies';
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
  ownerId?: string;
  version?: number;
  notes?: string;
}
const names = { contacts: 'Contacts', companies: 'Companies' };

function Listing({ kind }: { kind: Kind }) {
  const [params, set] = useSearchParams();
  const [revision, bump] = useState(0);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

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
  const { result, error } = useResource<Entry[]>(
    '/' + kind + '?' + query,
    revision,
  );

  async function handleMergeContacts(
    primaryId: string,
    secondaryId: string,
    survivingData: Partial<Contact>,
  ) {
    setFailure('');
    setNotice('');
    const list = result?.data || [];
    const primary = list.find((c) => c.id === primaryId);
    const secondary = list.find((c) => c.id === secondaryId);
    try {
      await apiRequest('/contacts/merge', {
        method: 'POST',
        body: {
          primaryId,
          secondaryId,
          survivingData,
          primaryVersion: primary?.version,
          secondaryVersion: secondary?.version,
        },
      });
      setNotice('Merged duplicate contacts and preserved linked history.');
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    }
  }

  return (
    <>
      <div className="heading">
        <h1>{names[kind]}</h1>
        <div className="actions">
          {kind === 'contacts' && (result?.data.length || 0) >= 2 && (
            <button
              type="button"
              onClick={() => setMergeOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <GitMerge size={15} /> Merge duplicates
            </button>
          )}
          <Link className="primary button" to={'new?' + params}>
            Create {kind === 'contacts' ? 'contact' : 'company'}
          </Link>
        </div>
      </div>
      {companyId && (
        <p>
          <Link to={'/companies/' + encodeURIComponent(companyId)}>
            ← Company details
          </Link>
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {failure && (
        <p role="alert" className="problem">
          {failure}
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
                  <span>{r.ownerName}</span>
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

      {kind === 'contacts' && result && result.data.length >= 2 && (
        <ContactMergeModal
          isOpen={mergeOpen}
          onClose={() => setMergeOpen(false)}
          visibleContacts={result.data as unknown as Contact[]}
          onMergeContacts={handleMergeContacts}
        />
      )}
    </>
  );
}

function CompanyStakeholders({ company }: { company: Company }) {
  const { result, error } = useResource<Contact[]>(
    '/contacts?companyId=' + encodeURIComponent(company.id) + '&pageSize=50',
  );
  if (!result) return <LoadState error={error} />;
  if (!result.data.length) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <CompanyOrgChart company={company} companyContacts={result.data} />
    </div>
  );
}

function Record({ kind }: { kind: Kind; user: User }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { result, error } = useResource<Entry>(
    '/' + kind + '/' + encodeURIComponent(id!),
  );
  if (!result) return <LoadState error={error} />;
  const r = result.data;
  return (
    <>
      <Link to={'/' + kind + '?' + params}>← {names[kind]}</Link>
      <div className="heading">
        <h1>{r.name || r.title}</h1>
        <Link className="button" to={'edit?' + params}>
          Edit {kind === 'contacts' ? 'contact' : 'company'}
        </Link>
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
        <>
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
          <CompanyStakeholders company={r as unknown as Company} />
          <LiveAttachments entityType="company" entityId={r.id} />
        </>
      )}
      <LiveTimeline
        type={kind === 'companies' ? 'company' : 'contact'}
        id={r.id}
      />
    </>
  );
}

export default function Directory({ kind, user }: { kind: Kind; user: User }) {
  return (
    <Routes>
      <Route index element={<Listing kind={kind} />} />
      <Route path="new" element={<CustomerEditor kind={kind} />} />
      <Route path=":id/edit" element={<CustomerEditor kind={kind} />} />
      <Route path=":id" element={<Record kind={kind} user={user} />} />
    </Routes>
  );
}
