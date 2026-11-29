import {saveDemoFile, readDemoFile, deleteDemoFile} from '../../services/demo/fileStore';
import {parseCSV} from '../../shared/utils/csv';
import {validateLead} from '../../features/leads/model/leadValidation';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User,
  Team,
  Lead,
  Contact,
  Company,
  Deal,
  Pipeline,
  Task,
  Activity,
  CustomField,
  AuditLogItem,
  TrashItem,
  ImportJob,
  Notification,
  UserRole,
  Meeting,
  Attachment,
  AutomationRule,
} from '../../types';
import {
  SEED_USERS,
  SEED_TEAMS,
  SEED_PIPELINES,
  SEED_LEADS,
  SEED_CONTACTS,
  SEED_COMPANIES,
  SEED_DEALS,
  SEED_TASKS,
  SEED_MEETINGS,
  SEED_ACTIVITIES,
  SEED_ATTACHMENTS,
  SEED_CUSTOM_FIELDS,
  SEED_AUTOMATIONS,
  SEED_AUDIT_LOGS,
} from '../../data/demo/apiResponses';
import { CRMContext, ToastItem } from './CRMContext';
import {
  loadFromStorage,
  saveCRMStateToStorage,
  clearCRMStorage,
  downloadDatabaseSeedJSON,
  INITIAL_TRASH_ITEMS,
  INITIAL_IMPORT_JOBS,
  INITIAL_NOTIFICATIONS,
} from './persistence/crmStorage';
import {
  selectAllowedOwnerIds,
  selectByOwnerScope,
  selectVisibleActivities,
  findDuplicateMatch,
} from './selectors/visibilitySelectors';
import { createLeadContactCompanyActions } from './actions/leadContactCompanyActions';
import { createDealActions } from './actions/dealActions';
import { createTaskMeetingActivityActions } from './actions/taskMeetingActivityActions';
import { createAdminActions } from './actions/adminActions';
import { useNow } from '../../shared/hooks/useNow';
import { taskStatus } from '../../shared/utils/dates';


export const DemoCRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const now = useNow();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  // Default to 'all' in demo mode, or 'role_strict' in API mode
  const [scopeMode, setScopeMode] = useState<'all' | 'role_strict'>(
    loadFromStorage('scopeMode', 'all')
  );
  const [currentUser, setCurrentUser] = useState<User>(() =>
    loadFromStorage('currentUser', SEED_USERS[0])
  );
  const [users, setUsers] = useState<User[]>(() =>
    loadFromStorage('users', SEED_USERS)
  );
  const [teams, setTeams] = useState<Team[]>(() =>
    loadFromStorage('teams', SEED_TEAMS)
  );
  const [pipelines, setPipelines] = useState<Pipeline[]>(() =>
    loadFromStorage('pipelines', SEED_PIPELINES)
  );
  const [leads, setLeads] = useState<Lead[]>(() =>
    loadFromStorage('leads', SEED_LEADS)
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadFromStorage('contacts', SEED_CONTACTS)
  );
  const [companies, setCompanies] = useState<Company[]>(() =>
    loadFromStorage('companies', SEED_COMPANIES)
  );
  const [deals, setDeals] = useState<Deal[]>(() =>
    loadFromStorage('deals', SEED_DEALS)
  );
  const [tasks, setTasks] = useState<Task[]>(() =>
    loadFromStorage('tasks', SEED_TASKS)
  );
  const [meetings, setMeetings] = useState<Meeting[]>(() =>
    loadFromStorage('meetings', SEED_MEETINGS)
  );
  const [activities, setActivities] = useState<Activity[]>(() =>
    loadFromStorage('activities', SEED_ACTIVITIES)
  );
  const [attachments, setAttachments] = useState<Attachment[]>(() =>
    loadFromStorage('attachments', SEED_ATTACHMENTS)
  );
  const [customFields, setCustomFields] = useState<CustomField[]>(() =>
    loadFromStorage('customFields', SEED_CUSTOM_FIELDS)
  );
  const [automations, setAutomations] = useState<AutomationRule[]>(() =>
    loadFromStorage('automations', SEED_AUTOMATIONS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() =>
    loadFromStorage('auditLogs', SEED_AUDIT_LOGS)
  );
  const [trashItems, setTrashItems] = useState<TrashItem[]>(() =>
    loadFromStorage('trashItems', INITIAL_TRASH_ITEMS)
  );
  const [importJobs, setImportJobs] = useState<ImportJob[]>(loadFromStorage('importJobs', INITIAL_IMPORT_JOBS));
  const [notifications, setNotifications] = useState<Notification[]>(
    loadFromStorage('notifications', INITIAL_NOTIFICATIONS)
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const storageWarningShown = useRef(false);

  // One atomic browser snapshot keeps related changes together.
  useEffect(() => {
    const saved = saveCRMStateToStorage({
      leads,
      deals,
      contacts,
      companies,
      tasks,
      meetings,
      activities,
      users,
      teams,
      pipelines,
      customFields,
      trashItems, currentUser, attachments, automations, auditLogs, importJobs, notifications,
    });
    if (!saved && !storageWarningShown.current) {storageWarningShown.current=true;showToast('Browser storage is full or unavailable. Export demo data before closing.','warning');}
  }, [
    leads,
    deals,
    contacts,
    companies,
    tasks,
    meetings,
    activities,
    users,
    teams,
    pipelines,
    customFields,
    trashItems, currentUser, attachments, automations, auditLogs, importJobs, notifications,
  ]);

  const showToast = (message: string, type: ToastItem['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetSeedData = async () => {
    try {await deleteDemoFile();}catch {showToast('Could not clear demo files. Try again.','error');return false;}
    clearCRMStorage();
    setUsers(SEED_USERS);
    setTeams(SEED_TEAMS);
    setPipelines(SEED_PIPELINES);
    setLeads(SEED_LEADS);
    setContacts(SEED_CONTACTS);
    setCompanies(SEED_COMPANIES);
    setDeals(SEED_DEALS);
    setTasks(SEED_TASKS);
    setMeetings(SEED_MEETINGS);
    setActivities(SEED_ACTIVITIES);
    setAttachments(SEED_ATTACHMENTS);
    setCustomFields(SEED_CUSTOM_FIELDS);
    setAutomations(SEED_AUTOMATIONS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setTrashItems(INITIAL_TRASH_ITEMS);setImportJobs(INITIAL_IMPORT_JOBS);setNotifications(INITIAL_NOTIFICATIONS);setCurrentUser(SEED_USERS[0]);setScopeMode('all');
    showToast('Demo data reset', 'info');
  };

  const exportDatabaseSeedJSON = () => {
    downloadDatabaseSeedJSON({
      users,
      teams,
      pipelines,
      leads,
      contacts,
      companies,
      deals,
      tasks,
      meetings,
      activities,
      attachments,
      custom_fields: customFields,
      automation_rules: automations,
      audit_logs: auditLogs,
      trash_items: trashItems,
    });
    showToast('Demo data downloaded');
  };

  const switchRole = (role: UserRole) => {
    let targetUser: User;
    if (role === 'admin') {
      targetUser = users.find((u) => u.role === 'admin') || SEED_USERS[4];
    } else if (role === 'manager') {
      targetUser = users.find((u) => u.role === 'manager') || SEED_USERS[0];
    } else {
      targetUser = users.find((u) => u.role === 'executive') || SEED_USERS[1];
    }
    setCurrentUser(targetUser);
    showToast(`Switched active persona to ${targetUser.name} (${role.toUpperCase()})`, 'info');
  };

  const login = (email: string, roleOrPassword?: string) => {
    const role = ['admin','manager','executive'].includes(roleOrPassword || '') ? roleOrPassword as UserRole : undefined;
    if (!role && roleOrPassword !== 'Password123!') return false;
    const found = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.status === 'active'
    );
    if (found) {
      setCurrentUser(found);
      setIsAuthenticated(true);
      showToast(`Signed in as ${found.name} (${found.role.toUpperCase()})`, 'info');
      return true;
    }
    if (role) {
      switchRole(role);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    showToast('Signed out of SalesDesk CRM', 'info');
  };

  const allowedOwnerIds = useMemo(
    () => selectAllowedOwnerIds({ scopeMode, currentUser, users, teams }),
    [scopeMode, currentUser, users, teams]
  );

  const visibleLeads = useMemo(
    () => selectByOwnerScope(leads, (l) => l.ownerId, scopeMode, currentUser.role, allowedOwnerIds),
    [leads, scopeMode, currentUser.role, allowedOwnerIds]
  );

  const visibleDeals = useMemo(
    () => selectByOwnerScope(deals, (d) => d.ownerId, scopeMode, currentUser.role, allowedOwnerIds),
    [deals, scopeMode, currentUser.role, allowedOwnerIds]
  );

  const visibleContacts = useMemo(
    () =>
      selectByOwnerScope(contacts, (c) => c.ownerId, scopeMode, currentUser.role, allowedOwnerIds),
    [contacts, scopeMode, currentUser.role, allowedOwnerIds]
  );

  const visibleCompanies = useMemo(
    () =>
      selectByOwnerScope(companies, (c) => c.ownerId, scopeMode, currentUser.role, allowedOwnerIds),
    [companies, scopeMode, currentUser.role, allowedOwnerIds]
  );

  const visibleTasks = useMemo(
    () =>
      selectByOwnerScope(tasks, (t) => t.assigneeId, scopeMode, currentUser.role, allowedOwnerIds).map((task) => ({ ...task, status: taskStatus(task, now) })),
    [tasks, scopeMode, currentUser.role, allowedOwnerIds, now]
  );

  const visibleMeetings = useMemo(
    () =>
      selectByOwnerScope(meetings, (m) => m.ownerId, scopeMode, currentUser.role, allowedOwnerIds),
    [meetings, scopeMode, currentUser.role, allowedOwnerIds]
  );

  const visibleRecordIds = useMemo(() => {
    const ids = new Set<string>();
    visibleLeads.forEach((l) => ids.add(l.id));
    visibleDeals.forEach((d) => ids.add(d.id));
    visibleContacts.forEach((c) => ids.add(c.id));
    visibleCompanies.forEach((co) => ids.add(co.id));
    return ids;
  }, [visibleLeads, visibleDeals, visibleContacts, visibleCompanies]);

  const visibleActivities = useMemo(
    () =>
      selectVisibleActivities(
        activities,
        scopeMode,
        currentUser.role,
        allowedOwnerIds,
        visibleRecordIds
      ),
    [activities, scopeMode, currentUser.role, allowedOwnerIds, visibleRecordIds]
  );

  const checkDuplicate = (phone: string, email: string, excludeId?: string) =>
    findDuplicateMatch(
      leads,
      contacts,
      phone,
      email,
      excludeId,
      scopeMode === 'all' || currentUser.role === 'admin' ? undefined : allowedOwnerIds
    );

  const taskMeetingActivityActions = createTaskMeetingActivityActions({
    currentUser,
    tasks,
    setTasks,
    meetings,
    setMeetings,
    setActivities,
    setAttachments,
    setNotifications,
    showToast,
  });

  const leadContactCompanyActions = createLeadContactCompanyActions({
    currentUser,
    customFields,
    users,
    leads,
    setLeads,
    contacts,
    setContacts,
    companies,
    setCompanies,
    setDeals,
    pipelines,
    setAuditLogs,
    setTrashItems,
    checkDuplicate,
    logActivity: taskMeetingActivityActions.logActivity,
    showToast,
  });

  const dealActions = createDealActions({
    currentUser,
    deals,
    setDeals,
    pipelines,
    setTrashItems,
    showToast,
  });

  const adminActions = createAdminActions({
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
  });

  const importFile = async (file: File, policy: 'skip'|'update'|'create_anyway', mapping: Record<string,string>): Promise<ImportJob | false> => {
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Use CSV in this browser demo. Live mode also supports Excel uploads.');
      const rows = parseCSV(await file.text());
      const next = [...leads];
      const job: ImportJob = {id:`job-${crypto.randomUUID()}`,fileName:file.name,startedAt:new Date().toISOString(),status:'completed',policy,totalRows:rows.length,importedRows:0,updatedRows:0,skippedRows:0,failedRows:0,errors:[]};
      for (const [index,row] of rows.entries()) {
        const input: Record<string,any> = {customFields:{}};
        for (const [column,target] of Object.entries(mapping)) {if(target.startsWith('customFields.')) input.customFields[target.slice(13)]=row[column];else if(target) input[target]=row[column];}
        const candidate = validateLead({...input,name:input.name||'',company:input.company||'',phone:input.phone||'',email:input.email||'',source:input.source||'Other',status:'New',ownerId:currentUser.id,ownerName:currentUser.name},customFields);
        const error = Object.values(candidate.errors)[0];
        const duplicate = findDuplicateMatch(next,contacts,candidate.data.phone,candidate.data.email);
        if (error || duplicate && (policy==='create_anyway' || duplicate.entityType==='Contact')) {job.failedRows++;job.errors!.push({row:index+2,reason:error||'This phone or email already exists. No duplicate was created.',rawData:JSON.stringify(row)});continue;}
        if (duplicate) {if(policy==='skip'){job.skippedRows++;continue;}const found=next.findIndex(lead=>lead.id===duplicate.id);next[found]={...next[found],...candidate.data,version:(next[found].version||1)+1};job.updatedRows++;}
        else {next.unshift({...candidate.data,id:`lead-${crypto.randomUUID()}`,created:new Date().toISOString(),version:1});job.importedRows++;}
      }
      setLeads(next);setImportJobs(old=>[job,...old]);showToast(`Imported ${job.importedRows}, updated ${job.updatedRows}, failed ${job.failedRows}.`);return job;
    } catch(error) {showToast((error as Error).message,'error');return false;}
  };
  const uploadDemoAttachment = async (attachment: Omit<Attachment,'id'|'uploadedAt'|'uploadedBy'>) => {
    try {
      if (!attachment.contentBase64 || attachment.fileSize > 10*1024*1024) throw new Error('Choose a real file up to 10 MB.');
      const id=`att-${crypto.randomUUID()}`;
      await saveDemoFile(id,attachment.contentBase64);
      const {contentBase64,...metadata}=attachment;
      setAttachments(old=>[{...metadata,id,uploadedAt:new Date().toISOString(),uploadedBy:currentUser.name},...old]);showToast('File saved in this browser');return {success:true};
    } catch(error) {showToast((error as Error).message,'error');return {success:false,error:(error as Error).message};}
  };
  const downloadAttachment = async (attachment: Attachment) => {
    try {
      const base64=await readDemoFile(attachment.id);
      if(!base64) throw new Error('This is sample metadata. Upload a file to try downloading it.');
      const blob=new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:attachment.fileType});
      const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=attachment.fileName;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error){showToast((error as Error).message,'error');}
  };

  return (
    <CRMContext.Provider
      value={{
        now, mode: 'demo', sessionState: isAuthenticated ? 'authenticated' : 'unauthenticated',
        isAuthenticated,
        login,
        logout,
        currentUser,
        setCurrentUser,
        switchRole,
        scopeMode,
        setScopeMode,
        resetSeedData,
        exportDatabaseSeedJSON,
        users,
        teams,
        pipelines,
        customFields,
        notifications,
        auditLogs,
        trashItems,
        importJobs,
        attachments,
        automations,
        toasts,
        showToast,
        dismissToast,
        visibleLeads,
        visibleDeals,
        visibleContacts,
        visibleCompanies,
        visibleTasks,
        visibleMeetings,
        visibleActivities,
        contacts: visibleContacts,
        companies: visibleCompanies,
        rawLeads: leads,
        rawDeals: deals,
        rawContacts: contacts,
        checkDuplicate,
        ...leadContactCompanyActions,
        ...dealActions,
        ...taskMeetingActivityActions,
        ...adminActions,
        importFile, downloadAttachment, uploadAttachment: uploadDemoAttachment,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};
