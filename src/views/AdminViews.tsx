import React, { useState } from 'react';
import {
  Plus,
  Search,
  AlertTriangle,
  Trash2,
  Edit,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  TextInput,
  Select,
  PermissionDenied,
} from '../components/common/UIComponents';
import { formatDateTime, formatBDT } from '../utils/formatters';
import { User, UserRole } from '../types';

// --- D33, D34, D35: USERS & TEAMS MANAGEMENT VIEW (Matching Screen 6 of Overview Board) ---
export const UsersTeamsView: React.FC = () => {
  const {
    users,
    teams,
    addUser,
    updateUser,
    deactivateUser,
    addTeam,
    currentUser,
  } = useCRM();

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

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const tm = teams.find((t) => t.id === newUserTeamId) || teams[0];
    addUser({
      name: newUserName,
      email: newUserEmail,
      avatar:
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
      role: newUserRole,
      teamId: tm.id,
      teamName: tm.name,
      status: 'active',
      targetThisMonth: Number(newUserTarget),
    });
    setIsAddUserOpen(false);
    setNewUserName('');
    setNewUserEmail('');
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const mgr = users.find((u) => u.id === newTeamManagerId) || users[0];
    addTeam({
      name: newTeamName,
      managerId: mgr.id,
      managerName: mgr.name,
      memberIds: [mgr.id],
      totalTarget: Number(newTeamTarget),
    });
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

      {/* 3 Tabs (Matching Screen 6 in 04-component-and-screen-overview.png) */}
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

      {/* TAB 1: USERS DIRECTORY (D33 & D34) */}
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

      {/* TAB 2: TEAMS MANAGEMENT (D35) */}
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

      {/* D34: EDIT USER ACCESS MODAL */}
      {editingUser && (
        <Modal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          title={`User & Access Detail: ${editingUser.name} (D34)`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateUser(editingUser.id, editingUser);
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

      {/* I14: DEACTIVATE USER WITH MANDATORY REASSIGNMENT MODAL */}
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
              onClick={() => {
                if (selectedUserToDeactivate) {
                  deactivateUser(selectedUserToDeactivate.id, reassigneeId);
                  setSelectedUserToDeactivate(null);
                }
              }}
            >
              Reassign Work & Deactivate
            </Button>
          </div>
        </div>
      </Modal>

      {/* D35: ADD TEAM MODAL */}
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

// --- D37 & I13: CUSTOM FIELDS BUILDER VIEW ---
export const CustomFieldsView: React.FC = () => {
  const { customFields, addCustomField, deleteCustomField } = useCRM();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [entity, setEntity] = useState<'lead' | 'contact' | 'company' | 'deal'>('lead');
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'text' | 'number' | 'date' | 'dropdown' | 'checkbox'>('text');
  const [required, setRequired] = useState(false);
  const [optionsText, setOptionsText] = useState('Option A, Option B, Option C');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    addCustomField({
      entityType: entity,
      name: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      label,
      type,
      required,
      options:
        type === 'dropdown'
          ? optionsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    });

    setIsAddOpen(false);
    setLabel('');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Custom Fields Builder
            </h1>
            <Badge variant="primary" size="sm">
              D37 · Dynamic Schema
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            No-code fields (text, number, date, dropdown, checkbox) automatically appear in forms
            and detail views.
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddOpen(true)}
        >
          New Custom Field (I13)
        </Button>
      </div>

      <Card noPadding className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
            <tr>
              <th className="py-3 px-4 font-semibold">Entity</th>
              <th className="py-3 px-3 font-semibold">Display Label</th>
              <th className="py-3 px-3 font-semibold">Field Key</th>
              <th className="py-3 px-3 font-semibold">Data Type</th>
              <th className="py-3 px-3 font-semibold">Required</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1EE]">
            {customFields.map((cf) => (
              <tr key={cf.id} className="hover:bg-[#F6F7FC]">
                <td className="py-3 px-4 font-bold text-[#6558DC] capitalize">{cf.entityType}</td>
                <td className="py-3 px-3 font-bold text-[#18213D]">{cf.label}</td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#667085]">{cf.name}</td>
                <td className="py-3 px-3 uppercase text-[10px] font-bold text-[#667085]">
                  {cf.type}
                  {cf.options && ` (${cf.options.join(', ')})`}
                </td>
                <td className="py-3 px-3">
                  <Badge variant={cf.required ? 'danger' : 'neutral'}>
                    {cf.required ? 'Required' : 'Optional'}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => deleteCustomField(cf.id)}
                    className="p-1 text-[#667085] hover:text-[#DB5867] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Custom Field Editor & Preview (I13)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Target CRM Entity *"
              value={entity}
              onChange={(e) => setEntity(e.target.value as any)}
            >
              <option value="lead">Lead</option>
              <option value="deal">Deal</option>
              <option value="contact">Contact</option>
              <option value="company">Company</option>
            </Select>
            <Select
              label="Field Type *"
              value={type}
              onChange={(e) => setType(e.target.value as any)}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
              <option value="dropdown">Dropdown</option>
              <option value="checkbox">Checkbox</option>
            </Select>
          </div>

          <TextInput
            label="Field Label *"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Factory Headcount"
            required
          />

          {type === 'dropdown' && (
            <TextInput
              label="Dropdown Options (comma-separated) *"
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              required
            />
          )}

          <label className="flex items-center gap-2 text-xs font-semibold text-[#18213D] cursor-pointer">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="rounded text-[#6558DC]"
            />
            <span>Require this field before saving {entity} forms</span>
          </label>

          {/* Live Preview Box */}
          <div className="p-3 bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px] space-y-1.5">
            <div className="text-[10px] font-bold uppercase text-[#667085]">Live Form Preview</div>
            <div className="text-xs font-semibold text-[#18213D]">
              {label || 'Field Label'} {required && <span className="text-[#DB5867]">*</span>}
            </div>
            <div className="text-[11px] text-[#667085]">
              Renders as a {type} control inside Add/Edit {entity} and Detail panels.
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Custom Field
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// --- D41: DEDICATED AUDIT LOG VIEW ---
export const AuditLogView: React.FC = () => {
  const { auditLogs, currentUser } = useCRM();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  if (currentUser.role !== 'admin') {
    return <PermissionDenied title="403 — Admin Access Required for System Audit Log" />;
  }

  const filtered = auditLogs.filter((l) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      l.actorName.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q) ||
      (l.entityTitle || '').toLowerCase().includes(q);
    const matchesAction = actionFilter === 'All' || l.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              System Audit Log
            </h1>
            <Badge variant="primary" size="sm">
              D41 · {filtered.length} Events
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Immutable history of record creation, edits, reassignments, stage changes, and soft
            deletions with old vs. new values.
          </p>
        </div>
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="p-3.5 border-b border-[#DCE1EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search actor, entity, or record..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F6F7FC] border border-[#DCE1EE] rounded-[5px]"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#F6F7FC] border border-[#DCE1EE] rounded px-3 py-1.5 text-xs font-semibold"
          >
            <option value="All">All Actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="reassign">Reassign</option>
            <option value="stage_change">Stage Change</option>
            <option value="delete">Soft Delete</option>
            <option value="restore">Restore</option>
            <option value="merge">Merge</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Timestamp (Asia/Dhaka)</th>
                <th className="py-3 px-3 font-semibold">Actor</th>
                <th className="py-3 px-3 font-semibold">Entity</th>
                <th className="py-3 px-3 font-semibold">Action</th>
                <th className="py-3 px-4 font-semibold">Old Value → New Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#F6F7FC]">
                  <td className="py-3 px-4 text-[#667085] font-mono text-[11px]">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#18213D]">{log.actorName}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-[#6558DC]">{log.entityType}</span>
                    {log.entityTitle && (
                      <span className="text-[#667085] ml-1">({log.entityTitle})</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant="neutral" size="sm">
                      {log.action.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-[#18213D]">
                    {log.oldValue && log.newValue ? (
                      <span>
                        <span className="line-through text-[#DB5867] mr-1.5">{log.oldValue}</span>→{' '}
                        <span className="font-semibold text-[#28A76A] ml-1">{log.newValue}</span>
                      </span>
                    ) : (
                      log.newValue || log.fieldChanged || 'Recorded'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// --- D42 & I15: DEDICATED TRASH & 30-DAY RESTORE VIEW ---
export const TrashView: React.FC = () => {
  const { trashItems, restoreTrashItem, permanentDeleteTrashItem, currentUser } = useCRM();

  if (currentUser.role !== 'admin') {
    return <PermissionDenied title="403 — Only Administrators Can Restore Deleted Records" />;
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
            Trash & 30-Day Restore
          </h1>
          <Badge variant="primary" size="sm">
            D42 · {trashItems.length} Soft-Deleted Records
          </Badge>
        </div>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Soft-deleted leads, contacts, companies, and deals can be restored within 30 days.
        </p>
      </div>

      <Card noPadding className="overflow-hidden">
        {trashItems.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#667085]">
            Trash is currently empty. Soft-deleted records will appear here for 30 days.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-3 px-4 font-semibold">Record Title</th>
                <th className="py-3 px-3 font-semibold">Entity Type</th>
                <th className="py-3 px-3 font-semibold">Deleted By</th>
                <th className="py-3 px-3 font-semibold">Deleted At</th>
                <th className="py-3 px-3 font-semibold">Restore Window</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {trashItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F6F7FC]">
                  <td className="py-3 px-4 font-bold text-[#18213D]">{item.title}</td>
                  <td className="py-3 px-3 capitalize font-semibold text-[#6558DC]">
                    {item.entityType}
                  </td>
                  <td className="py-3 px-3 text-[#667085]">{item.deletedBy}</td>
                  <td className="py-3 px-3 text-[#667085]">{formatDateTime(item.deletedAt)}</td>
                  <td className="py-3 px-3">
                    <Badge variant="warning">{item.daysRemaining} days remaining</Badge>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <Button
                      size="sm"
                      variant="success"
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => restoreTrashItem(item.id)}
                    >
                      Restore (I15)
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#DB5867]"
                      onClick={() => permanentDeleteTrashItem(item.id)}
                    >
                      Purge
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
};
