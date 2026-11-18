import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  GitBranch,
  Sliders,
  FileSpreadsheet,
  History,
  Trash2,
  Settings,
  Plus,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  UploadCloud,
  FileText,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, TextInput, Select } from '../components/common/UIComponents';
import { formatDate } from '../utils/formatters';
import { User, CustomField } from '../types';

export const UsersTeamsView: React.FC = () => {
  const { users, teams, deactivateUser, currentUser } = useCRM();
  const [selectedUserToDeactivate, setSelectedUserToDeactivate] = useState<User | null>(null);
  const [reassigneeId, setReassigneeId] = useState(users[0]?.id || '');
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);

  const handleOpenDeactivate = (user: User) => {
    setSelectedUserToDeactivate(user);
    // choose another user by default
    const other = users.find(u => u.id !== user.id);
    if (other) setReassigneeId(other.id);
    setIsDeactivateModalOpen(true);
  };

  const handleConfirmDeactivate = () => {
    if (selectedUserToDeactivate && reassigneeId) {
      deactivateUser(selectedUserToDeactivate.id, reassigneeId);
      setIsDeactivateModalOpen(false);
      setSelectedUserToDeactivate(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Users & Teams Directory</h1>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Role-based permissions (Admin, Manager, Executive) and team structures.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Teams Summary */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-[#18213D]">Configured Teams ({teams.length})</h2>
          {teams.map(t => (
            <Card key={t.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#18213D]">{t.name}</h3>
                <Badge variant="primary">{t.memberIds.length} Members</Badge>
              </div>
              <p className="text-xs text-[#667085]">Manager: <strong>{t.managerName}</strong></p>
            </Card>
          ))}
        </div>

        {/* Users Table */}
        <div className="lg:col-span-2">
          <Card noPadding className="overflow-hidden">
            <div className="p-4 border-b border-[#DCE1EE] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#18213D]">All System Users ({users.length})</h2>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">User Name</th>
                  <th className="py-2.5 px-3 font-semibold">Role</th>
                  <th className="py-2.5 px-3 font-semibold">Team</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-[#F6F7FC] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#18213D] flex items-center gap-2.5">
                      <img src={u.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                      <span>{u.name}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="capitalize font-semibold text-[#6558DC]">{u.role}</span>
                    </td>
                    <td className="py-3 px-3 text-[#667085]">{u.teamName}</td>
                    <td className="py-3 px-3">
                      <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.status === 'active' && u.role !== 'admin' && currentUser.role === 'admin' && (
                        <button
                          onClick={() => handleOpenDeactivate(u)}
                          className="text-[11px] text-[#DB5867] hover:underline font-semibold"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>

      {/* DEACTIVATE USER WITH MANDATORY REASSIGNMENT MODAL (I14) */}
      <Modal
        isOpen={isDeactivateModalOpen}
        onClose={() => setIsDeactivateModalOpen(false)}
        title={`Deactivate User: ${selectedUserToDeactivate?.name}`}
        description="Business rule requires all open leads, deals, and tasks to be transferred to an active agent before deactivation."
      >
        <div className="space-y-4">
          <div className="p-3 bg-[#FFF5F5] border border-[#DB5867]/30 rounded-[5px] text-xs text-[#DB5867]">
            <AlertTriangle className="w-4 h-4 inline mr-1" />
            Warning: The user will immediately lose system access. All open pipeline records will be reassigned.
          </div>

          <Select
            label="Reassign All Open Work To *"
            value={reassigneeId}
            onChange={e => setReassigneeId(e.target.value)}
          >
            {users
              .filter(u => u.id !== selectedUserToDeactivate?.id && u.status === 'active')
              .map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.role.toUpperCase()} ({u.teamName})
                </option>
              ))}
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsDeactivateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDeactivate}>
              Reassign & Deactivate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const CustomFieldsView: React.FC = () => {
  const { customFields, addCustomField } = useCRM();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [entity, setEntity] = useState<'lead' | 'contact' | 'company' | 'deal'>('lead');
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'text' | 'number' | 'date' | 'dropdown' | 'checkbox'>('text');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    addCustomField({
      entityType: entity,
      name: label.toLowerCase().replace(/\s+/g, '_'),
      label,
      type,
      required: false,
    });

    setIsAddOpen(false);
    setLabel('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Custom Fields Builder</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Configure dynamic business attributes across leads, contacts, deals and accounts.
          </p>
        </div>

        <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIsAddOpen(true)}>
          New Field
        </Button>
      </div>

      <Card noPadding className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Entity Type</th>
              <th className="py-2.5 px-3 font-semibold">Field Label</th>
              <th className="py-2.5 px-3 font-semibold">Field Name</th>
              <th className="py-2.5 px-3 font-semibold">Data Type</th>
              <th className="py-2.5 px-4 font-semibold">Required</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1EE]">
            {customFields.map(cf => (
              <tr key={cf.id} className="hover:bg-[#F6F7FC] transition-colors">
                <td className="py-3 px-4 font-semibold text-[#6558DC] capitalize">{cf.entityType}</td>
                <td className="py-3 px-3 font-bold text-[#18213D]">{cf.label}</td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#667085]">{cf.name}</td>
                <td className="py-3 px-3 uppercase text-[10px] font-semibold text-[#667085]">{cf.type}</td>
                <td className="py-3 px-4">
                  <Badge variant={cf.required ? 'danger' : 'neutral'}>
                    {cf.required ? 'Mandatory' : 'Optional'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Custom Field"
        description="Extend the CRM database schema dynamically."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="CRM Entity"
            value={entity}
            onChange={e => setEntity(e.target.value as any)}
          >
            <option value="lead">Lead</option>
            <option value="deal">Deal</option>
            <option value="contact">Contact</option>
            <option value="company">Company</option>
          </Select>

          <TextInput
            label="Field Display Label *"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="e.g. Export Registration Number (ERC)"
            required
          />

          <Select
            label="Data Type"
            value={type}
            onChange={e => setType(e.target.value as any)}
          >
            <option value="text">Single Line Text</option>
            <option value="number">Numeric Value</option>
            <option value="date">Date Picker</option>
            <option value="dropdown">Dropdown List</option>
            <option value="checkbox">Yes / No Checkbox</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Custom Field</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AuditTrashView: React.FC = () => {
  const { auditLogs, trashItems, restoreTrashItem } = useCRM();

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* AUDIT LOG (D41) */}
      <div className="space-y-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">System Audit Log</h1>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Immutable tracking of reassignments, deletions, creations and state transitions.
          </p>
        </div>

        <Card noPadding className="overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-3 font-semibold">Actor</th>
                <th className="py-2.5 px-3 font-semibold">Entity</th>
                <th className="py-2.5 px-3 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {auditLogs.map(log => (
                <tr key={log.id} className="hover:bg-[#F6F7FC] transition-colors">
                  <td className="py-3 px-4 text-[#667085] font-mono text-[11px]">
                    {formatDate(log.timestamp)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#18213D]">{log.actorName}</td>
                  <td className="py-3 px-3 font-semibold text-[#6558DC]">{log.entityType}</td>
                  <td className="py-3 px-3 uppercase text-[10px] font-bold text-[#667085]">{log.action}</td>
                  <td className="py-3 px-4 text-[#18213D]">
                    {log.oldValue && log.newValue
                      ? `${log.oldValue} → ${log.newValue}`
                      : log.newValue || 'Action confirmed'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* TRASH & 30-DAY RESTORE (D42) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#18213D]">Trash & 30-Day Recovery</h2>
          <p className="text-xs text-[#667085]">Soft-deleted records can be restored by Admins within 30 days.</p>
        </div>

        <Card noPadding className="overflow-hidden">
          {trashItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#667085]">
              Trash is empty. No records have been soft-deleted.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Record Title</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Deleted By</th>
                  <th className="py-2.5 px-3 font-semibold">Retention Left</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {trashItems.map(item => (
                  <tr key={item.id} className="hover:bg-[#F6F7FC] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#18213D]">{item.title}</td>
                    <td className="py-3 px-3 capitalize text-[#6558DC] font-semibold">{item.entityType}</td>
                    <td className="py-3 px-3 text-[#667085]">{item.deletedBy}</td>
                    <td className="py-3 px-3 text-[#DB5867] font-semibold">{item.daysRemaining} days left</td>
                    <td className="py-3 px-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => restoreTrashItem(item.id)}>
                        Restore Record
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
};
