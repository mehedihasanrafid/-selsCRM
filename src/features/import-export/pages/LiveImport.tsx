import { FormEvent, useState } from 'react';
import { apiEndpoint, apiRequest } from '../../../services/api/apiClient';
import { errorMessage } from '../../../app/live/resource';

interface Preview {
  jobId: string;
  fileName: string;
  totalRows: number;
  headers: string[];
  suggestedMapping: Record<string, string>;
  sampleRows: Record<string, string>[];
}
interface Job {
  id: string;
  status: string;
  totalRows: number;
  processedRows: number;
  importedRows: number;
  updatedRows: number;
  skippedRows: number;
  failedRows: number;
  errors: { row: number; reason: string }[];
}
export default function LiveImport() {
  const [preview, showPreview] = useState<Preview>();
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [job, showJob] = useState<Job>();
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    fail('');
    try {
      const { data } = await apiRequest<Preview>('/imports/preview', {
        method: 'POST',
        body: new FormData(e.currentTarget),
      });
      showPreview(data);
      setMapping(data.suggestedMapping);
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!preview) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    fail('');
    try {
      const { data } = await apiRequest<Job>('/imports', {
        method: 'POST',
        body: {
          ...fields,
          jobId: preview.jobId,
          columnMapping: mapping,
          async: true,
        },
      });
      showJob(data);
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    if (!job) return;
    setBusy(true);
    fail('');
    try {
      showJob((await apiRequest<Job>('/imports/' + job.id)).data);
    } catch (e) {
      fail(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Import records</h1>
      <section className="panel">
        {error && (
          <p className="problem" role="alert">
            {error}
          </p>
        )}
        {job ? (
          <>
            <h2>{preview?.fileName}</h2>
            <p role="status">
              {job.status} · {job.processedRows} of {job.totalRows} processed
            </p>
            <dl>
              {Object.entries({
                Created: job.importedRows,
                Updated: job.updatedRows,
                Skipped: job.skippedRows,
                Failed: job.failedRows,
              }).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {job.errors.length > 0 && (
              <>
                <ul>
                  {job.errors.map((r) => (
                    <li key={r.row}>
                      Row {r.row} · {r.reason}
                    </li>
                  ))}
                </ul>
                <a
                  href={apiEndpoint('/imports/' + job.id + '/failed-csv').href}
                >
                  Download failed rows
                </a>
              </>
            )}
            <div className="actions">
              <button disabled={busy} onClick={refresh}>
                Refresh results
              </button>
              <button
                onClick={() => {
                  showJob(undefined);
                  showPreview(undefined);
                  fail('');
                }}
              >
                Start another import
              </button>
            </div>
          </>
        ) : preview ? (
          <form onSubmit={confirm}>
            <h2>Map {preview.fileName}</h2>
            <p>
              {preview.totalRows} data rows · First {preview.sampleRows.length}{' '}
              shown
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {preview.headers.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.sampleRows.map((r, i) => (
                    <tr key={i}>
                      {preview.headers.map((h) => (
                        <td key={h}>{r[h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="form-grid">
              {preview.headers.map((h) => (
                <label key={h}>
                  {h}
                  <select
                    value={mapping[h] || 'ignore'}
                    onChange={(e) =>
                      setMapping({ ...mapping, [h]: e.target.value })
                    }
                  >
                    {[
                      'ignore',
                      'name',
                      'company',
                      'phone',
                      'email',
                      'source',
                      'designation',
                      'notes',
                      'estimatedBudget',
                    ].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="filters">
              <label>
                Import as
                <select name="entityType">
                  <option value="lead">Leads</option>
                  <option value="contact">Contacts</option>
                </select>
              </label>
              <label>
                Duplicate records
                <select name="policy">
                  <option value="skip">Skip duplicates</option>
                  <option value="update">Update authorized matches</option>
                </select>
              </label>
              <button className="primary" disabled={busy}>
                Confirm import
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => showPreview(undefined)}
              >
                Choose another file
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={upload}>
            <h2>Choose a spreadsheet</h2>
            <label>
              CSV or Excel file
              <input
                name="file"
                type="file"
                accept=".csv,.xlsx,.xls"
                required
              />
            </label>
            <div className="actions">
              <button className="primary" disabled={busy}>
                {busy ? 'Reading file…' : 'Preview rows'}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
