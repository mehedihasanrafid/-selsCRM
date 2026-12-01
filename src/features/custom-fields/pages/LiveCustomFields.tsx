import { FormEvent, useState } from 'react';
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Modal } from '../../../shared/ui/Modal';
import { CustomField, User } from '../../../types';

const ENTITIES = ['all', 'lead', 'contact', 'company', 'deal'] as const;

export default function LiveCustomFields({ user }: { user: User }) {
  const [entityFilter, setEntityFilter] =
    useState<(typeof ENTITIES)[number]>('all');
  const [revision, bump] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [fieldType, setFieldType] = useState('text');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  const isAdmin = user.role === 'admin';
  const path =
    entityFilter === 'all'
      ? '/custom-fields'
      : '/custom-fields?entityType=' + encodeURIComponent(entityFilter);
  const { result, error } = useResource<CustomField[]>(path, revision);

  async function createField(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const type = String(fd.get('type') || 'text');
    const rawOptions = String(fd.get('options') || '');
    const options =
      type === 'dropdown'
        ? rawOptions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/custom-fields', {
        method: 'POST',
        body: {
          entityType: String(fd.get('entityType') || 'lead'),
          label: String(fd.get('label') || '').trim(),
          name: String(fd.get('name') || '').trim() || undefined,
          type,
          required: fd.get('required') === 'on',
          options,
        },
      });
      setCreateOpen(false);
      setFieldType('text');
      setNotice('Created custom field definition.');
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function archiveField(field: CustomField) {
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/custom-fields/' + encodeURIComponent(field.id), {
        method: 'DELETE',
      });
      setNotice(`Archived custom field "${field.label}".`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="heading">
        <h1>Custom fields</h1>
        <div className="actions">
          <div className="tabs" role="tablist" aria-label="Filter by module">
            {ENTITIES.map((ent) => (
              <button
                key={ent}
                type="button"
                role="tab"
                aria-selected={entityFilter === ent}
                className={entityFilter === ent ? 'active' : ''}
                onClick={() => setEntityFilter(ent)}
                style={{ textTransform: 'capitalize' }}
              >
                {ent}
              </button>
            ))}
          </div>
          {isAdmin && (
            <button
              type="button"
              className="primary"
              onClick={() => setCreateOpen(true)}
              style={{ gap: 6 }}
            >
              <Plus size={15} /> Add field
            </button>
          )}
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

      <section className="panel">
        <div className="panel-header">
          <h2>Active field definitions</h2>
          <SlidersHorizontal size={16} aria-hidden="true" />
        </div>
        {!result ? (
          <LoadState error={error} />
        ) : !result.data.length ? (
          <p className="subtle">No custom fields configured for this module.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Key</th>
                  <th>Module</th>
                  <th>Type</th>
                  <th>Required</th>
                  <th>Options</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {result.data.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.label}</strong>
                    </td>
                    <td>
                      <code>{f.name}</code>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {f.entityType}
                    </td>
                    <td>
                      <span className="pill info">{f.type}</span>
                    </td>
                    <td>{f.required ? 'Yes' : 'No'}</td>
                    <td>{f.options?.join(', ') || '—'}</td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => archiveField(f)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <Trash2 size={14} /> Archive
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add custom field"
        description="Adds a schema-validated field to leads, contacts, companies, or deals."
      >
        <form onSubmit={createField} style={{ display: 'grid', gap: 12 }}>
          <div className="form-grid">
            <label>
              Module *
              <select name="entityType" defaultValue="lead">
                <option value="lead">Lead</option>
                <option value="contact">Contact</option>
                <option value="company">Company</option>
                <option value="deal">Deal</option>
              </select>
            </label>
            <label>
              Field type *
              <select
                name="type"
                value={fieldType}
                onChange={(e) => setFieldType(e.target.value)}
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="dropdown">Dropdown</option>
                <option value="checkbox">Checkbox</option>
              </select>
            </label>
          </div>
          <div className="form-grid">
            <label>
              Display label *
              <input name="label" required placeholder="e.g. Trade License No" />
            </label>
            <label>
              Key (optional, snake_case)
              <input name="name" placeholder="trade_license_no" />
            </label>
          </div>
          {fieldType === 'dropdown' && (
            <label>
              Dropdown options (comma-separated) *
              <input
                name="options"
                required
                placeholder="Tier 1, Tier 2, Enterprise"
              />
            </label>
          )}
          <label className="check">
            <input type="checkbox" name="required" />
            Required on create/edit
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving…' : 'Create field'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
