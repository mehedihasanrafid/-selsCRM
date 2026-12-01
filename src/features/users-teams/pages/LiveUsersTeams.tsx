import { FormEvent, useState } from 'react';
import { Plus, Shield, Target, UserMinus, Users as UsersIcon } from 'lucide-react';
import { apiRequest } from '../../../services/api/apiClient';
import {
  errorMessage,
  LoadState,
  useResource,
} from '../../../app/live/resource';
import { Modal } from '../../../shared/ui/Modal';
import { formatBDT } from '../../../shared/utils/formatters';
import { Team, User } from '../../../types';

interface LiveUser extends User {
  version: number;
  targetThisMonthDecimal?: string;
  achievedThisMonthDecimal?: string;
}

interface TargetRow {
  userId: string;
  userName: string;
  role: string;
  status: string;
  teamName: string;
  month: string;
  targetAmountBdt: string;
  targetAmountNumber: number;
  achievedAmountNumber: number;
  achievementPercent: number | null;
}

function currentDhakaMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());
}

export default function LiveUsersTeams({ user }: { user: User }) {
  const [tab, setTab] = useState<'users' | 'teams' | 'targets'>('users');
  const [month, setMonth] = useState(currentDhakaMonth);
  const [revision, bump] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [editUser, setEditUser] = useState<LiveUser | null>(null);
  const [deactivateUser, setDeactivateUser] = useState<LiveUser | null>(null);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TargetRow | null>(null);

  const isAdmin = user.role === 'admin';
  const canEditTargets = user.role === 'admin' || user.role === 'manager';

  const usersRes = useResource<LiveUser[]>(
    '/users?month=' + encodeURIComponent(month),
    revision,
  );
  const teamsRes = useResource<Team[]>('/teams', revision);
  const targetsRes = useResource<{ month: string; targets: TargetRow[] }>(
    '/targets?month=' + encodeURIComponent(month),
    revision,
  );

  const users = usersRes.result?.data || [];
  const teams = teamsRes.result?.data || [];
  const activeUsers = users.filter((u) => u.status === 'active');

  async function handleCreateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: {
          name: String(fd.get('name') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          password: String(fd.get('password') || ''),
          role: String(fd.get('role') || 'executive'),
          teamId: String(fd.get('teamId') || ''),
          designation: String(fd.get('designation') || '').trim() || undefined,
          phone: String(fd.get('phone') || '').trim() || undefined,
          targetThisMonth: String(fd.get('targetThisMonth') || '1000000'),
        },
      });
      setCreateUserOpen(false);
      setNotice('Created new user account.');
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleEditUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editUser) return;
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/users/' + encodeURIComponent(editUser.id), {
        method: 'PATCH',
        body: {
          name: String(fd.get('name') || '').trim(),
          role: String(fd.get('role') || editUser.role),
          teamId: String(fd.get('teamId') || editUser.teamId),
          designation: String(fd.get('designation') || '').trim(),
          targetThisMonth: String(fd.get('targetThisMonth') || '0'),
          version: editUser.version,
        },
      });
      setEditUser(null);
      setNotice(`Updated ${editUser.name}.`);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!deactivateUser) return;
    const reassignToUserId = String(
      new FormData(e.currentTarget).get('reassignToUserId') || '',
    );
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        '/users/' + encodeURIComponent(deactivateUser.id) + '/deactivate',
        {
          method: 'POST',
          body: { reassignToUserId },
        },
      );
      setNotice(
        `Deactivated ${deactivateUser.name} and reassigned open work.`,
      );
      setDeactivateUser(null);
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateTeam(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest('/teams', {
        method: 'POST',
        body: {
          name: String(fd.get('name') || '').trim(),
          managerId: String(fd.get('managerId') || '').trim() || undefined,
        },
      });
      setCreateTeamOpen(false);
      setNotice('Created new sales team.');
      bump((n) => n + 1);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTarget(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editTarget) return;
    const targetAmountBdt = String(
      new FormData(e.currentTarget).get('targetAmountBdt') || '0',
    );
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      await apiRequest(
        `/targets/${encodeURIComponent(editTarget.userId)}/${encodeURIComponent(month)}`,
        {
          method: 'PUT',
          body: { targetAmountBdt },
        },
      );
      setNotice(`Saved ${month} target for ${editTarget.userName}.`);
      setEditTarget(null);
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
        <h1>Users, teams & targets</h1>
        <div className="actions">
          <div className="tabs" role="tablist" aria-label="Organization views">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'users'}
              className={tab === 'users' ? 'active' : ''}
              onClick={() => setTab('users')}
            >
              <UsersIcon size={14} /> Users
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'teams'}
              className={tab === 'teams' ? 'active' : ''}
              onClick={() => setTab('teams')}
            >
              <Shield size={14} /> Teams
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'targets'}
              className={tab === 'targets' ? 'active' : ''}
              onClick={() => setTab('targets')}
            >
              <Target size={14} /> Monthly targets
            </button>
          </div>
          {isAdmin && tab === 'users' && (
            <button
              type="button"
              className="primary"
              onClick={() => setCreateUserOpen(true)}
              style={{ gap: 6 }}
            >
              <Plus size={15} /> Add user
            </button>
          )}
          {isAdmin && tab === 'teams' && (
            <button
              type="button"
              className="primary"
              onClick={() => setCreateTeamOpen(true)}
              style={{ gap: 6 }}
            >
              <Plus size={15} /> Create team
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

      {tab === 'users' && (
        <section className="panel">
          {!usersRes.result ? (
            <LoadState error={usersRes.error} />
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Team</th>
                    <th>Status</th>
                    <th>Target ({month})</th>
                    <th>Achieved</th>
                    {isAdmin && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        <div className="subtle" style={{ margin: 0 }}>
                          {u.email}
                        </div>
                      </td>
                      <td>
                        <span className="pill info">{u.role}</span>
                      </td>
                      <td>{u.teamName}</td>
                      <td>
                        <span
                          className={
                            'pill ' +
                            (u.status === 'active' ? 'success' : 'danger')
                          }
                        >
                          {u.status}
                        </span>
                      </td>
                      <td>{formatBDT(u.targetThisMonth || 0)}</td>
                      <td>{formatBDT(u.achievedThisMonth || 0)}</td>
                      {isAdmin && (
                        <td>
                          <div className="actions" style={{ gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => setEditUser(u)}
                            >
                              Edit
                            </button>
                            {u.status === 'active' && u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() => setDeactivateUser(u)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <UserMinus size={14} /> Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'teams' && (
        <section className="panel">
          {!teamsRes.result ? (
            <LoadState error={teamsRes.error} />
          ) : (
            <div className="columns">
              {teams.map((t) => (
                <section className="panel" key={t.id} style={{ marginBottom: 0 }}>
                  <div className="panel-header">
                    <h2>{t.name}</h2>
                    <span className="pill info">
                      {t.memberIds.length} members
                    </span>
                  </div>
                  <dl>
                    <div>
                      <dt>Manager</dt>
                      <dd>{t.managerName}</dd>
                    </div>
                    <div>
                      <dt>Monthly target</dt>
                      <dd>{formatBDT(t.totalTarget)}</dd>
                    </div>
                    <div>
                      <dt>Achieved</dt>
                      <dd>{formatBDT(t.achievedValue || 0)}</dd>
                    </div>
                    <div>
                      <dt>Won deals / New leads</dt>
                      <dd>
                        {t.wonDealsCount} won · {t.newLeadsCount} leads
                      </dd>
                    </div>
                  </dl>
                </section>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'targets' && (
        <section className="panel">
          <div className="panel-header">
            <h2>Monthly sales targets</h2>
            <label>
              Month
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </label>
          </div>
          {!targetsRes.result ? (
            <LoadState error={targetsRes.error} />
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Representative</th>
                    <th>Team</th>
                    <th>Target</th>
                    <th>Achieved</th>
                    <th>Attainment</th>
                    {canEditTargets && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {targetsRes.result.data.targets.map((row) => (
                    <tr key={row.userId}>
                      <td>
                        <strong>{row.userName}</strong>
                      </td>
                      <td>{row.teamName}</td>
                      <td>{formatBDT(row.targetAmountNumber)}</td>
                      <td>{formatBDT(row.achievedAmountNumber)}</td>
                      <td>
                        <span className="pill info">
                          {row.achievementPercent !== null
                            ? `${row.achievementPercent}%`
                            : 'N/A'}
                        </span>
                      </td>
                      {canEditTargets && (
                        <td>
                          <button
                            type="button"
                            onClick={() => setEditTarget(row)}
                          >
                            Set target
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
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={createUserOpen}
        onClose={() => setCreateUserOpen(false)}
        title="Add CRM user"
        description="Creates an active user with hashed password and initial monthly target."
      >
        <form onSubmit={handleCreateUser} style={{ display: 'grid', gap: 12 }}>
          <div className="form-grid">
            <label>
              Full name *
              <input name="name" required />
            </label>
            <label>
              Corporate email *
              <input name="email" type="email" required />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Initial password (min 8 chars) *
              <input name="password" type="password" minLength={8} required />
            </label>
            <label>
              Role *
              <select name="role" defaultValue="executive">
                <option value="executive">Sales Executive</option>
                <option value="manager">Sales Manager</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          </div>
          <div className="form-grid">
            <label>
              Team *
              <select name="teamId" required defaultValue={teams[0]?.id || ''}>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Monthly target (BDT)
              <input
                name="targetThisMonth"
                type="number"
                min="0"
                step="0.01"
                defaultValue="1000000"
              />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Designation
              <input name="designation" placeholder="e.g. Senior Executive" />
            </label>
            <label>
              BD phone
              <input name="phone" placeholder="+8801711000000" />
            </label>
          </div>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateUserOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create user'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title="Edit user account"
        description="Updates role, team assignment, and monthly sales target."
      >
        {editUser && (
          <form onSubmit={handleEditUser} style={{ display: 'grid', gap: 12 }}>
            <label>
              Full name *
              <input name="name" required defaultValue={editUser.name} />
            </label>
            <div className="form-grid">
              <label>
                Role
                <select name="role" defaultValue={editUser.role}>
                  <option value="executive">Sales Executive</option>
                  <option value="manager">Sales Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label>
                Team
                <select name="teamId" defaultValue={editUser.teamId}>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label>
                Designation
                <input
                  name="designation"
                  defaultValue={editUser.designation || ''}
                />
              </label>
              <label>
                Monthly target (BDT)
                <input
                  name="targetThisMonth"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={
                    editUser.targetThisMonthDecimal ||
                    String(editUser.targetThisMonth || 0)
                  }
                />
              </label>
            </div>
            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setEditUser(null)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save user'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Deactivate User Modal */}
      <Modal
        isOpen={Boolean(deactivateUser)}
        onClose={() => setDeactivateUser(null)}
        title="Deactivate user & reassign work"
        description="Revokes sessions and atomically reassigns open leads, deals, and tasks."
      >
        {deactivateUser && (
          <form
            onSubmit={handleDeactivateUser}
            style={{ display: 'grid', gap: 12 }}
          >
            <p>
              Select an active user to take over open records from{' '}
              <strong>{deactivateUser.name}</strong>:
            </p>
            <label>
              Replacement owner *
              <select name="reassignToUserId" required defaultValue="">
                <option value="">Choose active owner</option>
                {activeUsers
                  .filter((u) => u.id !== deactivateUser.id)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.teamName})
                    </option>
                  ))}
              </select>
            </label>
            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setDeactivateUser(null)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Deactivating…' : 'Confirm deactivation'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Create Team Modal */}
      <Modal
        isOpen={createTeamOpen}
        onClose={() => setCreateTeamOpen(false)}
        title="Create sales team"
      >
        <form onSubmit={handleCreateTeam} style={{ display: 'grid', gap: 12 }}>
          <label>
            Team name *
            <input name="name" required placeholder="e.g. Dhaka Enterprise" />
          </label>
          <label>
            Manager
            <select name="managerId" defaultValue="">
              <option value="">Unassigned</option>
              {activeUsers
                .filter((u) => u.role === 'manager' || u.role === 'admin')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
            </select>
          </label>
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCreateTeamOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Target Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Set monthly sales target"
      >
        {editTarget && (
          <form onSubmit={handleSaveTarget} style={{ display: 'grid', gap: 12 }}>
            <p>
              Monthly target for <strong>{editTarget.userName}</strong> ({month}
              )
            </p>
            <label>
              Target amount (BDT) *
              <input
                name="targetAmountBdt"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue={editTarget.targetAmountBdt}
              />
            </label>
            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setEditTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save target'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
