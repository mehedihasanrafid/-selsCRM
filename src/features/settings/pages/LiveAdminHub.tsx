import { FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileClock,
  Plus,
  RotateCcw,
  Settings as SettingsIcon,
  Trash2,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Modal } from '../../../shared/ui/Modal';
import { AuditLogItem, AutomationRule, User } from '../../../types';

interface LiveTrashItem {
  id: string;
  entityType: 'lead' | 'contact' | 'company' | 'deal';
  title: string;
  deletedAt: string;
  deletedBy: string;
  daysRemaining: number;
  expired: boolean;
}

interface SystemSettings {
  currency: string;
  timezone: string;
  phoneFormat: string;
  taskReminderLeadMinutes: number;
  maxAttachmentBytes: number;
  trashRetentionDays: number;
}

export function LiveAuditLog({ user }: { user: User }) {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const search = params.get('search') || '';
  const action = params.get('action') || 'All';

  if (user.role !== 'admin') {
    return (
      <section className="panel">
        <h1>Audit log</h1>
        <p role="alert" className="problem">
          Administrator access is required to inspect the immutable audit log.
        </p>
      </section>
    );
  }

  const query = new URLSearchParams({
    page: String(page),
    pageSize: '25',
    search,
    action,
  });
  const { result, error } = useResource<AuditLogItem[]>('/audit?' + query);

  return (
    <>
      <div className="heading">
        <h1>Immutable audit log</h1>
        <FileClock size={20} aria-hidden="true" />
      </div>

      <section className="panel">
        <form
          className="actions"
          style={{ marginBottom: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setParams({
              search: String(fd.get('search') || ''),
              action: String(fd.get('action') || 'All'),
              page: '1',
            });
          }}
        >
          <label>
            Search events
            <input
              name="search"
              type="search"
              defaultValue={search}
              key={search}
              placeholder="Actor, entity, or value…"
            />
          </label>
          <label>
            Action
            <select name="action" defaultValue={action} key={action}>
              {[
                'All',
                'create',
                'update',
                'delete',
                'restore',
                'status_change',
                'stage_change',
                'reopen',
                'conversion',
                'merge',
                'config_change',
              ].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Filter</button>
        </form>

        {!result ? (
          <LoadState error={error} />
        ) : (
          <>
            <p className="subtle">{result.meta.total} audit events</p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp (Dhaka)</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {new Date(log.timestamp).toLocaleString('en-GB', {
                          timeZone: 'Asia/Dhaka',
                        })}
                      </td>
                      <td>
                        <strong>{log.actorName}</strong>
                      </td>
                      <td>
                        <span className="pill info">{log.action}</span>
                      </td>
                      <td>
                        {log.entityType}
                        {log.entityTitle ? ` · ${log.entityTitle}` : ''}
                      </td>
                      <td>
                        {log.fieldChanged ? `${log.fieldChanged}: ` : ''}
                        {log.oldValue ? `${log.oldValue} → ` : ''}
                        {log.newValue || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pager">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setParams({ search, action, page: String(page - 1) })
                }
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                type="button"
                disabled={page >= (result.meta.totalPages || 1)}
                onClick={() =>
                  setParams({ search, action, page: String(page + 1) })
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

export function LiveTrash({ user }: { user: User }) {
  const [revision, bump] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const [purgeItem, setPurgeItem] = useState<LiveTrashItem | null>(null);

  if (user.role !== 'admin') {
    return (
      <section className="panel">
        <h1>Trash & restore</h1>
        <p role="alert" className="problem">
          Administrator access is required to manage deleted records.
        </p>
      </section>
    );
  }

  const { result, error } = useResource<LiveTrashItem[]>('/trash', revision);

  async function restore(item: LiveTrashItem) {
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        `/trash/${encodeURIComponent(item.entityType)}/${encodeURIComponent(item.id)}/restore`,
        { method: 'POST' },
      );
      setNotice(`Restored ${item.entityType}: ${item.title}.`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function purge() {
    if (!purgeItem) return;
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        `/trash/${encodeURIComponent(purgeItem.entityType)}/${encodeURIComponent(purgeItem.id)}`,
        { method: 'DELETE' },
      );
      setNotice(`Permanently purged ${purgeItem.title}.`);
      setPurgeItem(null);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="heading">
        <h1>Trash & 30-day restore</h1>
        <Trash2 size={20} aria-hidden="true" />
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
        {!result ? (
          <LoadState error={error} />
        ) : !result.data.length ? (
          <p className="subtle">Trash is empty.</p>
        ) : (
          <ul className="rows">
            {result.data.map((item) => (
              <li key={`${item.entityType}-${item.id}`}>
                <div>
                  <div className="actions" style={{ gap: 8 }}>
                    <span className="pill">{item.entityType}</span>
                    <strong>{item.title}</strong>
                  </div>
                  <p>
                    Deleted by {item.deletedBy} ·{' '}
                    {new Date(item.deletedAt).toLocaleString('en-GB', {
                      timeZone: 'Asia/Dhaka',
                    })}{' '}
                    ·{' '}
                    {item.expired
                      ? 'Restore window expired'
                      : `${item.daysRemaining} day(s) remaining`}
                  </p>
                </div>
                <div className="actions">
                  {!item.expired && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => restore(item)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <RotateCcw size={14} /> Restore
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPurgeItem(item)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <Trash2 size={14} /> Purge
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        isOpen={Boolean(purgeItem)}
        onClose={() => setPurgeItem(null)}
        title="Permanently purge record"
        description="This action permanently deletes the record and cannot be undone."
      >
        <div style={{ display: 'grid', gap: 12 }}>
          <p>
            Permanently purge <strong>{purgeItem?.title}</strong>?
          </p>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setPurgeItem(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={purge}
            >
              {busy ? 'Purging…' : 'Confirm permanent purge'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function LiveAutomations({ user }: { user: User }) {
  const [revision, bump] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  const isAdmin = user.role === 'admin';
  const { result, error } = useResource<AutomationRule[]>(
    '/automations',
    revision,
  );

  async function toggleRule(rule: AutomationRule) {
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        '/automations/' + encodeURIComponent(rule.id) + '/toggle',
        { method: 'PATCH' },
      );
      setNotice(
        `${rule.enabled ? 'Disabled' : 'Enabled'} rule "${rule.name}".`,
      );
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function createRule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/automations', {
        method: 'POST',
        body: {
          name: String(fd.get('name') || '').trim(),
          entityType: String(fd.get('entityType') || 'lead'),
          whenTrigger: String(fd.get('whenTrigger') || '').trim(),
          ifCondition: String(fd.get('ifCondition') || '').trim(),
          thenAction: String(fd.get('thenAction') || '').trim(),
        },
      });
      setCreateOpen(false);
      setNotice('Created automation rule.');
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
        <h1>Workflow automations</h1>
        {isAdmin && (
          <button
            type="button"
            className="primary"
            onClick={() => setCreateOpen(true)}
            style={{ gap: 6 }}
          >
            <Plus size={15} /> New rule
          </button>
        )}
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
          <h2>Configured rules</h2>
          <Zap size={16} aria-hidden="true" />
        </div>
        {!result ? (
          <LoadState error={error} />
        ) : !result.data.length ? (
          <p className="subtle">No automation rules configured.</p>
        ) : (
          <ul className="rows">
            {result.data.map((rule) => (
              <li key={rule.id}>
                <div>
                  <div className="actions" style={{ gap: 8 }}>
                    <span className="pill info">{rule.entityType}</span>
                    <strong>{rule.name}</strong>
                    <span
                      className={
                        'pill ' + (rule.enabled ? 'success' : 'danger')
                      }
                    >
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <p>
                    <strong>WHEN</strong> {rule.whenTrigger} ·{' '}
                    <strong>IF</strong> {rule.ifCondition} ·{' '}
                    <strong>THEN</strong> {rule.thenAction}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => toggleRule(rule)}
                  >
                    {rule.enabled ? 'Disable' : 'Enable'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create automation rule"
        description="Define a structured WHEN / IF / THEN workflow rule."
      >
        <form onSubmit={createRule} style={{ display: 'grid', gap: 12 }}>
          <div className="form-grid">
            <label>
              Rule name *
              <input
                name="name"
                required
                placeholder="e.g. High-Value Deal Alert"
              />
            </label>
            <label>
              Module *
              <select name="entityType" defaultValue="deal">
                <option value="lead">Lead</option>
                <option value="deal">Deal</option>
                <option value="task">Task</option>
              </select>
            </label>
          </div>
          <label>
            WHEN trigger *
            <input
              name="whenTrigger"
              required
              placeholder="e.g. Deal enters Proposal Sent"
            />
          </label>
          <label>
            IF condition *
            <input
              name="ifCondition"
              required
              placeholder="e.g. Value >= 1,000,000 BDT"
            />
          </label>
          <label>
            THEN action *
            <input
              name="thenAction"
              required
              placeholder="e.g. Notify Sales Manager & create review task"
            />
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving…' : 'Create rule'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function LiveSettings({ user }: { user: User }) {
  const { result, error } = useResource<SystemSettings>('/settings');
  const s = result?.data;

  return (
    <>
      <div className="heading">
        <h1>Workspace settings</h1>
        <SettingsIcon size={20} aria-hidden="true" />
      </div>

      <section className="panel">
        <h2>Runtime environment & policies</h2>
        {!s ? (
          <LoadState error={error} />
        ) : (
          <dl>
            <div>
              <dt>Currency</dt>
              <dd>{s.currency} (৳)</dd>
            </div>
            <div>
              <dt>Business timezone</dt>
              <dd>{s.timezone}</dd>
            </div>
            <div>
              <dt>Phone format</dt>
              <dd>{s.phoneFormat}</dd>
            </div>
            <div>
              <dt>Task reminder lead</dt>
              <dd>{s.taskReminderLeadMinutes} minutes</dd>
            </div>
            <div>
              <dt>Max attachment size</dt>
              <dd>{Math.round(s.maxAttachmentBytes / (1024 * 1024))} MB</dd>
            </div>
            <div>
              <dt>Trash retention window</dt>
              <dd>{s.trashRetentionDays} days</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="panel">
        <h2>Administration workspaces</h2>
        <div className="actions">
          <Link to="/profile">My Profile</Link>
          <Link to="/users">Users, Teams & Targets</Link>
          <Link to="/pipelines">Sales Pipelines</Link>
          <Link to="/custom-fields">Custom Fields</Link>
          <Link to="/automations">Automations</Link>
          {user.role === 'admin' && (
            <>
              <Link to="/audit">Audit Log</Link>
              <Link to="/trash">Trash & Restore</Link>
            </>
          )}
        </div>
      </section>
    </>
  );
}
