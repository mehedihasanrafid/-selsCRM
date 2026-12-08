import { ChangeEvent, useRef, useState } from 'react';
import { Download, FileText, Trash2, UploadCloud } from 'lucide-react';
import { apiEndpoint, apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Attachment } from '../../../types';
import { formatFileSize } from '../../../shared/utils/formatters';

export default function LiveAttachments({
  entityType,
  entityId,
  revision = 0,
}: {
  entityType: 'deal' | 'company' | 'lead';
  entityId: string;
  revision?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localRev, bump] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');

  const { result, error } = useResource<Attachment[]>(
    `/attachments?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`,
    revision + localRev,
  );

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('entityType', entityType);
      form.append('entityId', entityId);
      await apiRequest('/attachments', { method: 'POST', body: form });
      setNotice(`Uploaded ${file.name}.`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function remove(id: string, fileName: string) {
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/attachments/' + encodeURIComponent(id), {
        method: 'DELETE',
      });
      setNotice(`Removed ${fileName}.`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>
            Files & attachments
            {result ? ` (${result.data.length})` : ''}
          </h2>
          <p className="subtle" style={{ margin: '4px 0 0' }}>
            PDF, XLSX, XLS, DOCX, PNG, JPG, or CSV · max 10 MB
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.xlsx,.xls,.docx,.png,.jpg,.jpeg,.csv"
            style={{ display: 'none' }}
            onChange={onFileChange}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <UploadCloud size={15} />
            {busy ? 'Uploading…' : 'Upload file'}
          </button>
        </div>
      </div>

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

      {!result ? (
        <LoadState error={error} />
      ) : !result.data.length ? (
        <p className="subtle">No files attached to this record yet.</p>
      ) : (
        <ul className="rows">
          {result.data.map((att) => (
            <li key={att.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileText size={18} aria-hidden="true" />
                <div>
                  <strong>{att.fileName}</strong>
                  <p>
                    {formatFileSize(att.fileSize)} · {att.uploadedBy} ·{' '}
                    {att.uploadedAt}
                  </p>
                </div>
              </div>
              <div className="actions">
                <a
                  href={apiEndpoint(
                    '/attachments/' + encodeURIComponent(att.id) + '/download',
                  ).toString()}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Download size={14} /> Download
                </a>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(att.id, att.fileName)}
                  aria-label={`Remove ${att.fileName}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
