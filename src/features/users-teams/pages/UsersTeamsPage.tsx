import React, { useState } from 'react';
import { Plus, Search, AlertTriangle } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Modal, TextInput, Select } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { User, UserRole } from '../../../types';

export const UsersTeamsPage: React.FC = () => {
  const { users, teams, addUser, updateUser, deactivateUser, addTeam } = useCRM();

  const [activeTab, setActiveTab] = useState<'users' | 'teams' | 'roles'>('users');
  const [searchTerm, setSearchTerm] = useState('');
  const [teamFilter, setTeamFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedUserToDeactivate, setSelectedUserToDeactivate] = useState<User | null>(null);
  const [reassigneeId, setReassigneeId] = useState(users[0]?.id || '');
  const [isAddTeamOpen, setIsAddTeamOpen] = useState(false);

  // Add User Form
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('executive');
  const [newUserTeamId, setNewUserTeamId] = useState(teams[0]?.id || 'team-alpha');
  const [newUserTarget, setNewUserTarget] = useState(1200000);

  // Add Team Form
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamManagerId, setNewTeamManagerId] = useState(users[0]?.id || 'u-1');
  const [newTeamTarget, setNewTeamTarget] = useState(2000000);

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesTeam = teamFilter === 'All' || u.teamName === teamFilter;
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'All' || u.status === statusFilter;
    return matchesSearch && matchesTeam && matchesRole && matchesStatus;
  });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const tm = teams.find((t) => t.id === newUserTeamId) || teams[0];
    if ((await addUser({
      name: newUserName, password:newUserPassword,
      email: newUserEmail,
      avatar:
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
      role: newUserRole,
      teamId: tm.id,
      teamName: tm.name,
      status: 'active',
      targetThisMonth: Number(newUserTarget),
    })) === false) return;
    setIsAddUserOpen(false);
    setNewUserName('');
    setNewUserEmail('');
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const mgr = users.find((u) => u.id === newTeamManagerId) || users[0];
    if ((await addTeam({
      name: newTeamName,
      managerId: mgr.id,
      managerName: mgr.name,
      memberIds: [mgr.id],
      totalTarget: Number(newTeamTarget),
    })) === false) return;
    setIsAddTeamOpen(false);
    setNewTeamName('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Users & Teams
            </h1>
            <Badge variant="primary" size="sm">
              D33–D35
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Manage user accounts, role assignments, 3-team hierarchy, and safe deactivation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'teams' ? (
            <Button
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setIsAddTeamOpen(true)}
            >
              Add Team
            </Button>
          ) : (
            <Button
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setIsAddUserOpen(true)}
            >
              Add User
            </Button>
          )}
        </div>
      </div>

      {/* 3 Tabs */}
      <div className="flex items-center gap-6 border-b border-[#DCE1EE] text-xs font-semibold">
        {[
          { id: 'users', label: `Users (${users.length})` },
          { id: 'teams', label: `Teams (${teams.length})` },
          { id: 'roles', label: 'Roles & Permissions' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'border-[#6558DC] text-[#6558DC]'
                : 'border-transparent text-[#667085] hover:text-[#18213D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: USERS DIRECTORY */}
      {activeTab === 'users' && (
        <Card noPadding className="overflow-hidden">
          <div className="p-3.5 border-b border-[#DCE1EE] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2.5 py-1.5 font-semibold"
              >
                <option value="All">Team: All</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2.5 py-1.5 font-semibold"
              >
                <option value="All">Role: All</option>
                <option value="admin">Admin</option>
                <option value="manager">Sales Manager</option>
                <option value="executive">Sales Executive</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-2.5 py-1.5 font-semibold"
              >
                <option value="All">Status: All</option>
                <option value="active">Active</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-3 font-semibold">Role</th>
                  <th className="py-3 px-3 font-semibold">Team</th>
                  <th className="py-3 px-3 font-semibold">Email</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F6F7FC] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#18213D] flex items-center gap-2.5">
                      <img
                        src={u.avatar}
                        alt=""
                        className="w-7 h-7 rounded-full object-cover border border-[#DCE1EE]"
                      />
                      <span>{u.name}</span>
                    </td>
                    <td className="py-3 px-3 capitalize font-semibold text-[#6558DC]">
                      {u.role === 'manager'
                        ? 'Sales Manager'
                        : u.role === 'executive'
                        ? 'Sales Executive'
                        : 'Admin'}
                    </td>
                    <td className="py-3 px-3 text-[#18213D]">{u.teamName}</td>
                    <td className="py-3 px-3 text-[#667085]">{u.email}</td>
                    <td className="py-3 px-3">
                      <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                        {u.status === 'active' ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingUser(u)}
                        className="text-[11px] font-semibold text-[#6558DC] hover:underline cursor-pointer"
                      >
                        Edit Access (D34)
                      </button>
                      {u.status === 'active' && u.role !== 'admin' && (
                        <button
                          onClick={() => {
                            setSelectedUserToDeactivate(u);
                            const other = users.find(
                              (usr) => usr.id !== u.id && usr.status === 'active'
                            );
                            if (other) setReassigneeId(other.id);
                          }}
                          className="text-[11px] font-semibold text-[#DB5867] hover:underline cursor-pointer"
                        >
                          Deactivate (I14)
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: TEAMS MANAGEMENT */}
      {activeTab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {teams.map((t) => (
            <Card key={t.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#18213D]">{t.name}</h3>
                <Badge variant="primary">{t.memberIds.length} Members</Badge>
              </div>
              <div className="text-xs text-[#667085] space-y-1">
                <div>
                  Team Manager: <strong className="text-[#18213D]">{t.managerName}</strong>
                </div>
                <div>
                  Monthly Team Quota:{' '}
                  <strong className="text-[#28A76A]">{formatBDT(t.totalTarget)}</strong>
                </div>
              </div>
              <div className="pt-2 border-t border-[#DCE1EE] space-y-1.5 text-xs">
                <div className="font-semibold text-[#667085]">Assigned Members:</div>
                {users
                  .filter((u) => u.teamId === t.id || t.memberIds.includes(u.id))
                  .map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-0.5">
                      <span className="font-medium text-[#18213D]">{m.name}</span>
                      <span className="text-[11px] capitalize text-[#667085]">{m.role}</span>
                    </div>
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: ROLES & PERMISSIONS MATRIX */}
      {activeTab === 'roles' && (
        <Card noPadding className="overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Record Scope</th>
                <th className="py-3 px-4 font-semibold">Key Restrictions & Capabilities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              <tr>
                <td className="py-3.5 px-4 font-bold text-[#18213D]">Sales Executive</td>
                <td className="py-3.5 px-4 text-[#6558DC] font-semibold">
                  Only owned leads, contacts, deals, tasks
                </td>
                <td className="py-3.5 px-4 text-[#667085]">
                  Cannot inspect another executive's records by URL, search, or export. Cannot
                  reopen closed Won/Lost deals.
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-bold text-[#18213D]">Sales Manager</td>
                <td className="py-3.5 px-4 text-[#6558DC] font-semibold">
                  Records owned by own team
                </td>
                <td className="py-3.5 px-4 text-[#667085]">
                  Can reassign leads/deals within own team and set team targets. Cannot inspect
                  other teams or reopen closed Won/Lost deals.
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-bold text-[#18213D]">Administrator</td>
                <td className="py-3.5 px-4 text-[#28A76A] font-semibold">
                  All company records across all teams
                </td>
                <td className="py-3.5 px-4 text-[#667085]">
                  Manages users, teams, pipelines, custom fields, audit log, 30-day trash restore,
                  and can reopen closed Won/Lost deals.
                </td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {/* ADD USER MODAL */}
      <Modal
        isOpen={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        title="Create New User Account (D33)"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <TextInput label="Initial password (at least 8 characters)" type="password" value={newUserPassword} onChange={event=>setNewUserPassword(event.target.value)} required />
          <TextInput
            label="Full Name *"
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            required
          />
          <TextInput
            label="Corporate Email *"
            type="email"
            value={newUserEmail}
            onChange={(e) => setNewUserEmail(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Role *"
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as UserRole)}
            >
              <option value="executive">Sales Executive</option>
              <option value="manager">Sales Manager</option>
              <option value="admin">Administrator</option>
            </Select>
            <Select
              label="Team *"
              value={newUserTeamId}
              onChange={(e) => setNewUserTeamId(e.target.value)}
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <TextInput
            label="Monthly Quota Target (BDT ৳)"
            type="number"
            value={newUserTarget}
            onChange={(e) => setNewUserTarget(Number(e.target.value))}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddUserOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create User</Button>
          </div>
        </form>
      </Modal>

      {/* EDIT USER ACCESS MODAL */}
      {editingUser && (
        <Modal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          title={`User & Access Detail: ${editingUser.name} (D34)`}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if ((await updateUser(editingUser.id, editingUser)) === false) return;
              setEditingUser(null);
            }}
            className="space-y-4"
          >
            <Select
              label="Role Assignment"
              value={editingUser.role}
              onChange={(e) =>
                setEditingUser({ ...editingUser, role: e.target.value as UserRole })
              }
            >
              <option value="executive">Sales Executive</option>
              <option value="manager">Sales Manager</option>
              <option value="admin">Administrator</option>
            </Select>
            <Select
              label="Assigned Team"
              value={editingUser.teamId}
              onChange={(e) => {
                const tm = teams.find((t) => t.id === e.target.value);
                if (tm) {
                  setEditingUser({
                    ...editingUser,
                    teamId: tm.id,
                    teamName: tm.name,
                  });
                }
              }}
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
            <TextInput
              label="Monthly Target (BDT ৳)"
              type="number"
              value={editingUser.targetThisMonth}
              onChange={(e) =>
                setEditingUser({
                  ...editingUser,
                  targetThisMonth: Number(e.target.value),
                })
              }
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
              <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Role & Access</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* DEACTIVATE USER WITH MANDATORY REASSIGNMENT MODAL */}
      <Modal
        isOpen={!!selectedUserToDeactivate}
        onClose={() => setSelectedUserToDeactivate(null)}
        title={`Deactivate User: ${selectedUserToDeactivate?.name} (I14)`}
        description="All open leads, deals, and tasks must be reassigned before deactivation completes."
      >
        <div className="space-y-4">
          <div className="p-3 bg-[#FFF5F5] border border-[#DB5867]/30 rounded-[5px] text-xs text-[#DB5867]">
            <AlertTriangle className="w-4 h-4 inline mr-1" />
            Mandatory prerequisite: Select an active team member to receive all open records owned
            by {selectedUserToDeactivate?.name}.
          </div>

          <Select
            label="Reassign All Open Leads, Deals & Tasks To *"
            value={reassigneeId}
            onChange={(e) => setReassigneeId(e.target.value)}
          >
            {users
              .filter(
                (u) => u.id !== selectedUserToDeactivate?.id && u.status === 'active'
              )
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.role.toUpperCase()} ({u.teamName})
                </option>
              ))}
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setSelectedUserToDeactivate(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (selectedUserToDeactivate) {
                  if ((await deactivateUser(selectedUserToDeactivate.id, reassigneeId)) === false) return;
                  setSelectedUserToDeactivate(null);
                }
              }}
            >
              Reassign Work & Deactivate
            </Button>
          </div>
        </div>
      </Modal>

      {/* ADD TEAM MODAL */}
      <Modal
        isOpen={isAddTeamOpen}
        onClose={() => setIsAddTeamOpen(false)}
        title="Create New Sales Team (D35)"
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <TextInput
            label="Team Name *"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder="e.g. Team Delta (Enterprise)"
            required
          />
          <Select
            label="Team Manager *"
            value={newTeamManagerId}
            onChange={(e) => setNewTeamManagerId(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
          <TextInput
            label="Monthly Team Target (BDT ৳) *"
            type="number"
            value={newTeamTarget}
            onChange={(e) => setNewTeamTarget(Number(e.target.value))}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddTeamOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Team</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
