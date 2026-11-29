import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CRMContext, CRMContextType, ToastItem } from './CRMContext';
import { apiRequest, ApiClientError, clearAuthTokens, setAuthTokens, downloadApiFile } from '../../services/api/apiClient';
import { useNow } from '../../shared/hooks/useNow';
import { findDuplicateMatch } from './selectors/visibilitySelectors';
import type { User, Team, Lead, Contact, Company, Deal, Pipeline, Task, Meeting, Activity, Attachment, CustomField, Notification, AuditLogItem, TrashItem, ImportJob, AutomationRule } from '../../types';

type Snapshot = { users: User[]; teams: Team[]; leads: Lead[]; contacts: Contact[]; companies: Company[]; deals: Deal[]; pipelines: Pipeline[]; tasks: Task[]; meetings: Meeting[]; activities: Activity[]; attachments: Attachment[]; customFields: CustomField[]; notifications: Notification[]; auditLogs: AuditLogItem[]; trashItems: TrashItem[]; importJobs: ImportJob[]; automations: AutomationRule[] };
const empty = (): Snapshot => ({ users: [], teams: [], leads: [], contacts: [], companies: [], deals: [], pipelines: [], tasks: [], meetings: [], activities: [], attachments: [], customFields: [], notifications: [], auditLogs: [], trashItems: [], importJobs: [], automations: [] });
const anonymous: User = { id: '', name: '', email: '', avatar: '', role: 'executive', teamId: '', teamName: '', status: 'active', targetThisMonth: 0 };

export const ApiCRMProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const now = useNow();
  const [state, setState] = useState<Snapshot>(empty);
  const [currentUser, setCurrentUser] = useState<User>(anonymous);
  const [sessionState, setSessionState] = useState<'loading'|'authenticated'|'unauthenticated'|'error'>('loading');
  const [sessionError, setSessionError] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dataRevision, setDataRevision] = useState(0);
  const epoch = useRef(0);
  const activeUser = useRef<User>(anonymous);
  const leadQuery = useRef('pageSize=8');
  const [leadMeta, setLeadMeta] = useState({total:0,totalPages:1});
  const requestedDetails = useRef(new Map<string, string>());
  const showToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts(old => [...old, {id, message, type}]);
    window.setTimeout(() => setToasts(old => old.filter(item => item.id !== id)), 6000);
  }, []);
  const expire = useCallback(() => {
    epoch.current++;
    activeUser.current = anonymous;
    requestedDetails.current.clear();
    setCurrentUser(anonymous); setState(empty()); clearAuthTokens(); setSessionState('unauthenticated');
  }, []);
  const refresh = useCallback(async () => {
    const generation = epoch.current;
    const admin = activeUser.current.role === 'admin';
    const endpoints: Record<keyof Snapshot, string | null> = {
      users: '/users', teams: '/teams', pipelines: '/pipelines', leads: `/leads?${leadQuery.current}`,
      contacts: '/contacts?pageSize=100', companies: '/companies?pageSize=100', deals: '/deals?pageSize=100',
      tasks: '/tasks', meetings: '/meetings', activities: '/activities', attachments: '/attachments',
      customFields: '/custom-fields', notifications: '/notifications', importJobs: '/imports',
      auditLogs: admin ? '/audit' : null, trashItems: admin ? '/trash' : null, automations: admin ? '/automations' : null,
    };
    const entries = await Promise.all(Object.entries(endpoints).map(async ([key, path]) => {
      if (!path) return [key, []];
      const response = await apiRequest(path);
      if (key === 'leads' && generation === epoch.current) setLeadMeta({total:Number(response.meta.total || 0),totalPages:Math.max(1,Number(response.meta.totalPages || 1))});
      return [key,response.data];
    }));
    const fresh = Object.fromEntries(entries) as Snapshot;
    // A detail URL is independent of the currently loaded list page.
    for (const [entity, id] of requestedDetails.current) {
      try {
        const {data} = await apiRequest(`/${entity}/${encodeURIComponent(id)}`);
        const key = entity as 'leads'|'contacts'|'companies'|'deals';
        fresh[key] = [data, ...fresh[key].filter(row => row.id !== id)] as any;
      } catch (error) { if (!(error instanceof ApiClientError && error.statusCode === 404)) throw error; }
    }
    if (generation === epoch.current) {setState(fresh);setDataRevision(value=>value+1);}
  }, []);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const {data} = await apiRequest<{user: User; csrfToken: string}>('/auth/me');
        if (!data?.user?.id || !data.csrfToken) throw new Error('The server returned an invalid session.');
        if (!alive) return;
        activeUser.current = data.user; setCurrentUser(data.user); setAuthTokens({csrfToken: data.csrfToken});
        await refresh();
        if (alive) setSessionState('authenticated');
      } catch (error) {
        if (!alive) return;
        if (error instanceof ApiClientError && error.statusCode === 401) expire();
        else { setSessionError(error instanceof Error ? error.message : 'Cannot reach SalesDesk.'); setSessionState('error'); }
      }
    })();
    window.addEventListener('salesdesk:session-expired', expire);
    return () => {alive = false; window.removeEventListener('salesdesk:session-expired', expire);};
  }, [expire, refresh]);

  const mutate = async <T,>(path: string, method: 'POST'|'PATCH'|'PUT'|'DELETE', body?: unknown): Promise<T | false> => {
    try {
      const result = await apiRequest<T>(path, {method, body});
      try { await refresh(); } catch { showToast('Saved on the server. Refresh to load the latest records.', 'info'); }
      showToast('Saved to SalesDesk');
      return result.data;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not save. Please try again.', 'error');
      return false;
    }
  };
  const version = (rows: {id: string; version?: number}[], id: string) => {
    const value = rows.find(row => row.id === id)?.version;
    if (!value) throw new Error('Reload this record before saving.');
    return value;
  };
  const edit = (entity: keyof Snapshot, id: string, updates: unknown) => mutate<any>(`/${entity}/${encodeURIComponent(id)}`, 'PATCH', {...updates as object, version: version(state[entity], id)});
  const action = (entity: keyof Snapshot, id: string, name: string, body = {}) => mutate<any>(`/${entity}/${encodeURIComponent(id)}/${name}`, 'POST', {...body, version: version(state[entity], id)});
  const remove = (entity: keyof Snapshot, id: string) => mutate<any>(`/${entity}/${encodeURIComponent(id)}`, 'DELETE', {version: version(state[entity], id)});
  const leadSave = async (path: string, method: 'POST'|'PATCH', body: unknown) => {
    try {
      const {data} = await apiRequest<Lead>(path, {method, body});
      try {await refresh();} catch {showToast('Saved. Refresh to load the latest records.', 'info');}
      showToast('Lead saved to SalesDesk');
      return {success: true as const, lead: data};
    } catch (error) {
      const err = error as ApiClientError;
      showToast(err.message || 'Could not save lead.', 'error');
      return {success: false as const, errors: {...err.fieldErrors, form: err.message || 'Could not save lead.'}, duplicate: err.details?.duplicate};
    }
  };
  const bool = async (result: Promise<unknown>) => (await result) !== false;
  const taskSave = async (result: Promise<unknown>) => ({success: await bool(result), error: 'Could not save task. Review the server error and try again.'});
  const ensureRecord = useCallback(async (entity: 'leads'|'contacts'|'companies'|'deals', id: string) => {
    requestedDetails.current.set(entity, id);
    const generation = epoch.current;
    try {
      const {data} = await apiRequest(`/${entity}/${encodeURIComponent(id)}`);
      if (generation === epoch.current) setState(old => ({...old, [entity]: [data, ...old[entity].filter(row => row.id !== id)]}));
    } catch (error) {
      setState(old => ({...old, [entity]: old[entity].filter(row => row.id !== id)}));
      if (!(error instanceof ApiClientError && error.statusCode === 404)) showToast((error as Error).message, 'error');
    }
  }, [showToast]);
  const loadLeads = useCallback(async (query: string, signal?: AbortSignal) => {
    leadQuery.current = query;
    try {
      const response = await apiRequest<Lead[]>(`/leads?${query}`, {signal});
      if (signal?.aborted || leadQuery.current !== query) return;
      setState(old=>({...old,leads:response.data}));
      setLeadMeta({total:Number(response.meta.total || 0),totalPages:Math.max(1,Number(response.meta.totalPages || 1))});
    } catch(error) {if(!signal?.aborted) showToast((error as Error).message,'error');}
  }, [showToast]);
  const cacheRecords = useCallback((entity:'contacts'|'companies'|'deals',records:{id:string}[]) => {
    setState(old=>({...old,[entity]:[...records,...old[entity].filter(row=>!records.some(record=>record.id===row.id))]}));
  },[]);
  const value: CRMContextType = {
    ...state, now, dataRevision, cacheRecords, leadMeta, loadLeads, downloadAttachment: attachment => downloadApiFile(`/attachments/${attachment.id}/download`, attachment.fileName), mode: 'api', sessionState, sessionError, refresh, ensureRecord,
    isAuthenticated: sessionState === 'authenticated', currentUser,
    setCurrentUser: () => false, scopeMode: 'role_strict', setScopeMode: () => false,
    switchRole: () => showToast('Use your assigned account in live mode.', 'info'),
    resetSeedData: () => showToast('Demo reset is unavailable in live mode.', 'info'),
    exportDatabaseSeedJSON: () => showToast('Use a permission-scoped CSV export in live mode.', 'info'),
    toasts, showToast, dismissToast: id => setToasts(old => old.filter(row => row.id !== id)),
    login: async (email, password) => {
      try {
        epoch.current++;
        const {data} = await apiRequest<{user: User; csrfToken: string}>('/auth/login', {method:'POST', body:{email, password}});
        if (!data?.user?.id || !data.csrfToken) throw new Error('Invalid login response.');
        activeUser.current = data.user; setCurrentUser(data.user); setAuthTokens({csrfToken:data.csrfToken});
        await refresh(); setSessionState('authenticated'); setSessionError(''); return true;
      } catch(error) {setSessionError((error as Error).message); return false;}
    },
    logout: async () => {
      try {await apiRequest('/auth/logout', {method:'POST'}); expire(); return true;}
      catch(error) {showToast((error as Error).message, 'error'); return false;}
    },
    changePassword: async (currentPassword, newPassword) => {
      const result = await mutate<any>('/auth/change-password', 'POST', {currentPassword,newPassword});
      if (result !== false) {expire(); return true;} return false;
    },
    visibleLeads: state.leads, visibleContacts: state.contacts, visibleCompanies: state.companies,
    visibleDeals: state.deals, visibleTasks: state.tasks, visibleMeetings: state.meetings, visibleActivities: state.activities,
    rawLeads: state.leads, rawDeals: state.deals, rawContacts: state.contacts,
    checkDuplicate: (phone, email, excludeId) => findDuplicateMatch(state.leads, state.contacts, phone, email, excludeId),
    addLead: lead => leadSave('/leads','POST',lead),
    updateLead: (id, updates) => leadSave(`/leads/${id}`,'PATCH',{...updates,version:version(state.leads,id)}),
    deleteLead: id => bool(remove('leads',id)), qualifyLead: id => bool(action('leads',id,'qualify')),
    unqualifyLead: (id, reason) => bool(action('leads',id,'unqualify',{reason})),
    reassignLead: (id, ownerId) => bool(action('leads',id,'reassign',{ownerId})),
    convertLead: (id, options) => action('leads',id,'convert',options),
    addContact: contact => mutate<Contact>('/contacts','POST',contact), updateContact: (id,updates) => bool(edit('contacts',id,updates)), deleteContact: id => bool(remove('contacts',id)),
    mergeContacts: (primaryId, secondaryId, survivingData) => bool(mutate('/contacts/merge','POST',{primaryId,secondaryId,survivingData,primaryVersion:version(state.contacts,primaryId),secondaryVersion:version(state.contacts,secondaryId)})),
    addCompany: company => mutate<Company>('/companies','POST',company), updateCompany: (id,updates) => bool(edit('companies',id,updates)), deleteCompany: id => bool(remove('companies',id)),
    addDeal: deal => mutate<Deal>('/deals','POST',deal), updateDeal: (id,updates) => bool(edit('deals',id,updates)),
    moveDealStage: async (id,stageId) => ({success:await bool(action('deals',id,'stage',{stageId})),error:'Stage change failed. Please reload and try again.'}),
    markDealWon: id => bool(action('deals',id,'won')), markDealLost: (id,lossReason) => bool(action('deals',id,'lost',{lossReason})), deleteDeal: id => bool(remove('deals',id)),
    addTask: task => taskSave(mutate('/tasks','POST',task)), updateTask: (id,updates) => taskSave(edit('tasks',id,updates)),
    toggleTaskComplete: id => bool(action('tasks',id,'toggle')), deleteTask: id => bool(remove('tasks',id)),
    addMeeting: meeting => bool(mutate('/meetings','POST',meeting)), logMeetingOutcome: (id,outcome) => bool(action('meetings',id,'outcome',{outcome})),
    logActivity: activity => activity.type === 'stage_change' ? true : bool(mutate('/activities','POST',activity)),
    uploadAttachment: async attachment => ({success:await bool(mutate('/attachments','POST',attachment)),error:'Could not upload this file.'}), deleteAttachment: id => bool(mutate(`/attachments/${id}`,'DELETE')),
    markNotificationRead: id => bool(mutate(`/notifications/${id}/read`,'PATCH')), markAllNotificationsRead: () => bool(mutate('/notifications/read-all','POST')),
    restoreTrashItem: id => {const item=state.trashItems.find(row=>row.id===id);return item ? bool(mutate(`/trash/${item.entityType}/${id}/restore`,'POST')) : false;},
    permanentDeleteTrashItem: id => {const item=state.trashItems.find(row=>row.id===id);return item ? bool(mutate(`/trash/${item.entityType}/${id}`,'DELETE')) : false;},
    addCustomField: field => bool(mutate('/custom-fields','POST',field)), deleteCustomField: id => bool(mutate(`/custom-fields/${id}`,'DELETE')),
    addUser: user => bool(mutate('/users','POST',user)),
    updateUser: async (id, updates) => {
      if(id===currentUser.id && updates.role===undefined && updates.teamId===undefined && updates.targetThisMonth===undefined) {
        const result=await mutate<User>('/profile','PATCH',updates); if(result!==false) {setCurrentUser(result);activeUser.current=result;} return result!==false;
      }
      if(updates.targetThisMonth!==undefined) return bool(mutate(`/targets/${id}/${now.toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'}).slice(0,7)}`,'PUT',{targetAmountBdt:String(updates.targetThisMonth)}));
      return bool(edit('users',id,updates));
    },
    deactivateUser: (id,reassignToUserId) => bool(action('users',id,'deactivate',{reassignToUserId})),
    addTeam: team => bool(mutate('/teams','POST',team)), updateTeam: (id,updates) => bool(edit('teams',id,updates)),
    addPipeline: (name,stages) => bool(mutate('/pipelines','POST',{name,stages})),
    updatePipelineStages: (id,stages) => bool(mutate(`/pipelines/${id}/stages`,'PUT',{stages,version:version(state.pipelines,id)})),
    importFile: async (file, policy, mapping, previewJobId) => {
      const form = new FormData();if(previewJobId)form.append('jobId',previewJobId);else form.append('file',file);form.append('policy',policy);form.append('columnMapping',JSON.stringify(mapping));form.append('async','true');
      return mutate<ImportJob>('/imports','POST',form);
    },
    runBulkImport: async () => {showToast('Choose and upload a real file in the import wizard.', 'error'); return false as const;},
    toggleAutomation: id => {const rule=state.automations.find(row=>row.id===id);return bool(mutate(`/automations/${id}/toggle`,'PATCH',{enabled:!rule?.enabled}));},
    addAutomation: rule => bool(mutate('/automations','POST',rule)),
  };
  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
};
