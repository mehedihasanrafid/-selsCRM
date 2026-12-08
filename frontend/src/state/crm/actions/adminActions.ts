import React from 'react';
import {
  User,
  Team,
  Lead,
  Contact,
  Company,
  Deal,
  Task,
  Pipeline,
  DealStage,
  CustomField,
  TrashItem,
  ImportJob,
  AutomationRule,
} from '../../../types';
import { ToastItem } from '../CRMContext';

export function createAdminActions(deps: {
  currentUser: User;
  setCurrentUser: React.Dispatch<React.SetStateAction<User>>;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
  setPipelines: React.Dispatch<React.SetStateAction<Pipeline[]>>;
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  setDeals: React.Dispatch<React.SetStateAction<Deal[]>>;
  setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  setCustomFields: React.Dispatch<React.SetStateAction<CustomField[]>>;
  trashItems: TrashItem[];
  setTrashItems: React.Dispatch<React.SetStateAction<TrashItem[]>>;
  setImportJobs: React.Dispatch<React.SetStateAction<ImportJob[]>>;
  setAutomations: React.Dispatch<React.SetStateAction<AutomationRule[]>>;
  showToast: (message: string, type?: ToastItem['type']) => void;
}) {
  const {
    currentUser,
    setCurrentUser,
    users,
    setUsers,
    setTeams,
    setPipelines,
    setLeads,
    setDeals,
    setContacts,
    setCompanies,
    setTasks,
    setCustomFields,
    trashItems,
    setTrashItems,
    setImportJobs,
    setAutomations,
    showToast,
  } = deps;

  const restoreTrashItem = (id: string) => {
    const item = trashItems.find((t) => t.id === id);
    if (!item) return;

    if (item.entityType === 'lead') {
      setLeads((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'deal') {
      setDeals((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'contact') {
      setContacts((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'company') {
      setCompanies((prev) => [item.recordData, ...prev]);
    }

    setTrashItems((prev) => prev.filter((t) => t.id !== id));
    showToast(`Restored "${item.title}" from Trash`);
  };

  const permanentDeleteTrashItem = (id: string) => {
    setTrashItems((prev) => prev.filter((t) => t.id !== id));
    showToast('Record permanently purged', 'warning');
  };

  const addCustomField = (field: Omit<CustomField, 'id'>) => {
    setCustomFields((prev) => [...prev, { ...field, id: `cf-${Date.now()}` }]);
    showToast(`Custom field "${field.label}" added to ${field.entityType}s`);
  };

  const deleteCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
    showToast('Custom field removed', 'info');
  };

  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser: User = { ...userData, id: `u-${Date.now()}` };
    setUsers((prev) => [...prev, newUser]);
    setTeams((prev) =>
      prev.map((t) =>
        t.id === newUser.teamId ? { ...t, memberIds: [...t.memberIds, newUser.id] } : t
      )
    );
    showToast(`User "${newUser.name}" added to ${newUser.teamName}`);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...updates } : u)));
    if (currentUser.id === id) {
      setCurrentUser((prev) => ({ ...prev, ...updates }));
    }
    showToast('User account updated');
  };

  const deactivateUser = (userId: string, reassignToUserId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    const reassignee = users.find((u) => u.id === reassignToUserId);
    if (!targetUser || !reassignee) return;

    setLeads((prev) =>
      prev.map((l) =>
        l.ownerId === userId
          ? { ...l, ownerId: reassignee.id, ownerName: reassignee.name }
          : l
      )
    );
    setDeals((prev) =>
      prev.map((d) =>
        d.ownerId === userId
          ? { ...d, ownerId: reassignee.id, ownerName: reassignee.name }
          : d
      )
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.assigneeId === userId
          ? { ...t, assigneeId: reassignee.id, assigneeName: reassignee.name }
          : t
      )
    );
    updateUser(userId, { status: 'deactivated' });
    showToast(
      `Deactivated ${targetUser.name} and reassigned open records to ${reassignee.name}`,
      'warning'
    );
  };

  const addTeam = (teamData: Omit<Team, 'id'>) => {
    const newTeam: Team = { ...teamData, id: `team-${Date.now()}` };
    setTeams((prev) => [...prev, newTeam]);
    showToast(`Team "${newTeam.name}" created`);
  };

  const updateTeam = (id: string, updates: Partial<Team>) => {
    setTeams((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    showToast('Team settings updated');
  };

  const addPipeline = (name: string, stages: Omit<DealStage, 'id'>[]) => {
    const newPipe: Pipeline = {
      id: `pipe-${Date.now()}`,
      name,
      isDefault: false,
      stages: stages.map((s, idx) => ({ ...s, id: `stg-${Date.now()}-${idx}` })),
    };
    setPipelines((prev) => [...prev, newPipe]);
    showToast(`Pipeline "${name}" created`);
  };

  const updatePipelineStages = (pipelineId: string, stages: DealStage[]) => {
    setPipelines((prev) => prev.map((p) => (p.id === pipelineId ? { ...p, stages } : p)));
    showToast('Pipeline stages updated');
  };

  const runBulkImport = (
    fileName: string,
    policy: 'skip' | 'update' | 'create_anyway',
    sampleRowsCount = 250
  ): ImportJob => {
    const newLeadSample: Lead = {
      id: `lead-imp-${Date.now()}`,
      name: 'Ziaur Rahman (Imported)',
      company: 'Bengal Logistics Ltd.',
      phone: '01766-554433',
      email: 'zia@bengallogistics.bd',
      source: 'Trade Fair',
      status: 'New',
      leadScore: 80,
      estimatedBudget: 950000,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      created: new Date().toISOString(),
      tags: ['Imported Batch'],
    };
    setLeads((prev) => [newLeadSample, ...prev]);

    const job: ImportJob = {
      id: `job-${Date.now()}`,
      fileName,
      startedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
      status: 'completed',
      policy,
      totalRows: sampleRowsCount,
      importedRows: policy === 'create_anyway' ? sampleRowsCount - 1 : sampleRowsCount - 14,
      updatedRows: policy === 'update' ? 12 : 0,
      skippedRows: policy === 'skip' ? 12 : 0,
      failedRows: 2,
      errors: [
        {
          row: 19,
          reason: 'Invalid BD Phone Number (+880 check failed)',
          rawData: 'Karim,Delta Group,999123,karim@delta.com',
        },
        {
          row: 104,
          reason: 'Missing Mandatory Lead Name',
          rawData: ',Orion Pharma,01711223344,info@orion.com',
        },
      ],
    };
    setImportJobs((prev) => [job, ...prev]);
    showToast(`Import job "${fileName}" completed (${job.importedRows} imported)`);
    return job;
  };

  const toggleAutomation = (id: string) => {
    setAutomations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
    showToast('Automation rule status updated');
  };

  const addAutomation = (ruleData: Omit<AutomationRule, 'id' | 'createdBy'>) => {
    const newRule: AutomationRule = {
      ...ruleData,
      id: `auto-${Date.now()}`,
      createdBy: currentUser.name,
    };
    setAutomations((prev) => [newRule, ...prev]);
    showToast(`Automation rule "${newRule.name}" created`);
  };

  return {
    restoreTrashItem,
    permanentDeleteTrashItem,
    addCustomField,
    deleteCustomField,
    addUser,
    updateUser,
    deactivateUser,
    addTeam,
    updateTeam,
    addPipeline,
    updatePipelineStages,
    runBulkImport,
    toggleAutomation,
    addAutomation,
  };
}
