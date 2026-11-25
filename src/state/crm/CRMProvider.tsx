import React, { useState, useEffect, useMemo } from 'react';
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
} from '../../data/seeds';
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
import { CRM_DATA_MODE, apiRequest, setAuthTokens } from '../../services/api/apiClient';

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const now = useNow();
  const isApiMode = CRM_DATA_MODE === 'api';
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  // Default to 'all' in demo mode, or 'role_strict' in API mode
  const [scopeMode, setScopeMode] = useState<'all' | 'role_strict'>(
    isApiMode ? 'role_strict' : 'all'
  );
  const [currentUser, setCurrentUser] = useState<User>(() =>
    loadFromStorage('currentUser', SEED_USERS[0])
  );
  const [users, setUsers] = useState<User[]>(() =>
    isApiMode ? [] : loadFromStorage('users', SEED_USERS)
  );
  const [teams, setTeams] = useState<Team[]>(() =>
    isApiMode ? [] : loadFromStorage('teams', SEED_TEAMS)
  );
  const [pipelines, setPipelines] = useState<Pipeline[]>(() =>
    isApiMode ? SEED_PIPELINES : loadFromStorage('pipelines', SEED_PIPELINES)
  );
  const [leads, setLeads] = useState<Lead[]>(() =>
    isApiMode ? [] : loadFromStorage('leads', SEED_LEADS)
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    isApiMode ? [] : loadFromStorage('contacts', SEED_CONTACTS)
  );
  const [companies, setCompanies] = useState<Company[]>(() =>
    isApiMode ? [] : loadFromStorage('companies', SEED_COMPANIES)
  );
  const [deals, setDeals] = useState<Deal[]>(() =>
    isApiMode ? [] : loadFromStorage('deals', SEED_DEALS)
  );
  const [tasks, setTasks] = useState<Task[]>(() =>
    isApiMode ? [] : loadFromStorage('tasks', SEED_TASKS)
  );
  const [meetings, setMeetings] = useState<Meeting[]>(() =>
    isApiMode ? [] : loadFromStorage('meetings', SEED_MEETINGS)
  );
  const [activities, setActivities] = useState<Activity[]>(() =>
    isApiMode ? [] : loadFromStorage('activities', SEED_ACTIVITIES)
  );
  const [attachments, setAttachments] = useState<Attachment[]>(() =>
    isApiMode ? [] : loadFromStorage('attachments', SEED_ATTACHMENTS)
  );
  const [customFields, setCustomFields] = useState<CustomField[]>(() =>
    isApiMode ? [] : loadFromStorage('customFields', SEED_CUSTOM_FIELDS)
  );
  const [automations, setAutomations] = useState<AutomationRule[]>(() =>
    isApiMode ? [] : loadFromStorage('automations', SEED_AUTOMATIONS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() =>
    isApiMode ? [] : loadFromStorage('auditLogs', SEED_AUDIT_LOGS)
  );
  const [trashItems, setTrashItems] = useState<TrashItem[]>(() =>
    isApiMode ? [] : loadFromStorage('trashItems', INITIAL_TRASH_ITEMS)
  );
  const [importJobs, setImportJobs] = useState<ImportJob[]>(isApiMode ? [] : INITIAL_IMPORT_JOBS);
  const [notifications, setNotifications] = useState<Notification[]>(
    isApiMode ? [] : INITIAL_NOTIFICATIONS
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Persist changes to localStorage in demo mode
  useEffect(() => {
    if (isApiMode) return;
    saveCRMStateToStorage({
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
      trashItems,
    });
  }, [
    isApiMode,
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
    trashItems,
  ]);

  // Bootstrap from real backend API when VITE_CRM_DATA_MODE=api
  useEffect(() => {
    if (!isApiMode || !isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const [
          meRes,
          usersRes,
          teamsRes,
          pipesRes,
          leadsRes,
          contactsRes,
          companiesRes,
          dealsRes,
          tasksRes,
          meetingsRes,
          activitiesRes,
          cfRes,
          notifRes,
        ] = await Promise.all([
          apiRequest<User>('/auth/me'),
          apiRequest<User[]>('/users'),
          apiRequest<Team[]>('/teams'),
          apiRequest<Pipeline[]>('/pipelines'),
          apiRequest<Lead[]>('/leads?pageSize=100'),
          apiRequest<Contact[]>('/contacts?pageSize=100'),
          apiRequest<Company[]>('/companies?pageSize=100'),
          apiRequest<Deal[]>('/deals?pageSize=100'),
          apiRequest<Task[]>('/tasks'),
          apiRequest<Meeting[]>('/meetings'),
          apiRequest<Activity[]>('/activities'),
          apiRequest<CustomField[]>('/custom-fields'),
          apiRequest<Notification[]>('/notifications'),
        ]);
        if (cancelled) return;
        if (meRes.data) setCurrentUser(meRes.data);
        setUsers(usersRes.data || []);
        setTeams(teamsRes.data || []);
        if (pipesRes.data?.length) setPipelines(pipesRes.data);
        setLeads(leadsRes.data || []);
        setContacts(contactsRes.data || []);
        setCompanies(companiesRes.data || []);
        setDeals(dealsRes.data || []);
        setTasks(tasksRes.data || []);
        setMeetings(meetingsRes.data || []);
        setActivities(activitiesRes.data || []);
        setCustomFields(cfRes.data || []);
        setNotifications(notifRes.data || []);
      } catch (err: any) {
        if (!cancelled) {
          setToasts((prev) => [
            ...prev,
            {
              id: `toast-api-err-${Date.now()}`,
              message: err?.message || 'Failed to load data from SalesDesk CRM API',
              type: 'error',
            },
          ]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isApiMode, isAuthenticated]);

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

  const resetSeedData = () => {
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
    showToast('Database seed restored to fresh enterprise dataset!', 'info');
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
    showToast('Exported full relational JSON seed (salesdesk_crm_db_seed.json)');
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

  const login = (email: string, role?: UserRole) => {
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

  return (
    <CRMContext.Provider
      value={{
        now,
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
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};
