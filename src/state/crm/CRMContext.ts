import type { MaybePromise } from '../../services/api/contracts';
import type { LeadSaveResult } from '../../features/leads/model/leadValidation';
import { createContext } from 'react';
import {
  User,
  Team,
  Lead,
  Contact,
  Company,
  Deal,
  Pipeline,
  Task,
  TaskSaveResult,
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
  DuplicateMatch,
  DealStage,
} from '../../types';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface CRMContextType {
  now: Date;
  mode?: 'api' | 'demo';
  dataRevision?: number;
  cacheRecords?: (entity: 'contacts'|'companies'|'deals', records: {id:string}[]) => void;
  leadMeta?: {total: number; totalPages: number};
  loadLeads?: (query: string, signal?: AbortSignal) => Promise<void>;
  importFile?: (file: File, policy: 'skip'|'update'|'create_anyway', mapping: Record<string,string>, previewJobId?: string) => Promise<ImportJob | false>;
  downloadAttachment?: (attachment: Attachment) => Promise<void>;
  sessionState?: 'loading' | 'authenticated' | 'unauthenticated' | 'error';
  sessionError?: string;
  refresh?: () => Promise<void>;
  changePassword?: (currentPassword: string, newPassword: string) => Promise<boolean>;
  ensureRecord?: (entity: 'leads' | 'contacts' | 'companies' | 'deals', id: string) => Promise<void>;

  isAuthenticated: boolean;
  login: (email: string, roleOrPassword?: UserRole | string) => MaybePromise<boolean>;
  logout: () => MaybePromise<void | boolean>;
  currentUser: User;
  setCurrentUser: (u: User) => MaybePromise<void | boolean>;
  switchRole: (role: UserRole) => MaybePromise<void | boolean>;
  scopeMode: 'all' | 'role_strict';
  setScopeMode: (mode: 'all' | 'role_strict') => MaybePromise<void | boolean>;
  resetSeedData: () => MaybePromise<void | boolean>;
  exportDatabaseSeedJSON: () => MaybePromise<void | boolean>;

  users: User[];
  teams: Team[];
  pipelines: Pipeline[];
  customFields: CustomField[];
  notifications: Notification[];
  auditLogs: AuditLogItem[];
  trashItems: TrashItem[];
  importJobs: ImportJob[];
  attachments: Attachment[];
  automations: AutomationRule[];
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => MaybePromise<void | boolean>;
  dismissToast: (id: string) => MaybePromise<void | boolean>;

  // Visible records
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  visibleContacts: Contact[];
  visibleCompanies: Company[];
  visibleTasks: Task[];
  visibleMeetings: Meeting[];
  visibleActivities: Activity[];

  // Aliases
  contacts: Contact[];
  companies: Company[];
  rawLeads: Lead[];
  rawDeals: Deal[];
  rawContacts: Contact[];

  // Duplicate check
  checkDuplicate: (phone: string, email: string, excludeId?: string) => DuplicateMatch | null;

  // Lead Actions
  addLead: (
    lead: Omit<Lead, 'id' | 'created'>
  ) => MaybePromise<LeadSaveResult>;
  updateLead: (id: string, updates: Partial<Lead>) => MaybePromise<LeadSaveResult>;
  deleteLead: (id: string) => MaybePromise<void | boolean>;
  qualifyLead: (id: string) => MaybePromise<void | boolean>;
  unqualifyLead: (id: string, reason: Lead['unqualifiedReason']) => MaybePromise<void | boolean>;
  reassignLead: (id: string, newOwnerId: string) => MaybePromise<void | boolean>;
  convertLead: (
    id: string,
    options: {
      createContact: boolean;
      createCompany: boolean;
      createDeal: boolean;
      dealTitle?: string;
      dealValue?: number;
      pipelineId?: string;
      companyCustomFields?: Record<string,unknown>;
      contactCustomFields?: Record<string,unknown>;
      dealCustomFields?: Record<string,unknown>;
    }
  ) => MaybePromise<{ contactId?: string; companyId?: string; dealId?: string } | false>;

  // Contact & Company Actions
  addContact: (contact: Omit<Contact, 'id' | 'created'>) => MaybePromise<Contact | false>;
  updateContact: (id: string, updates: Partial<Contact>) => MaybePromise<void | boolean>;
  deleteContact: (id: string) => MaybePromise<void | boolean>;
  mergeContacts: (
    primaryId: string,
    secondaryId: string,
    survivingData: Partial<Contact>
  ) => MaybePromise<void | boolean>;

  addCompany: (
    company: Omit<Company, 'id' | 'created' | 'contactsCount' | 'dealsCount'>
  ) => MaybePromise<Company | false>;
  updateCompany: (id: string, updates: Partial<Company>) => MaybePromise<void | boolean>;
  deleteCompany: (id: string) => MaybePromise<void | boolean>;

  // Deal Actions
  addDeal: (deal: Omit<Deal, 'id' | 'created'>) => MaybePromise<Deal | false>;
  updateDeal: (id: string, updates: Partial<Deal>) => MaybePromise<void | boolean>;
  moveDealStage: (id: string, newStageId: string) => MaybePromise<{ success: boolean; error?: string }>;
  markDealWon: (id: string) => MaybePromise<void | boolean>;
  markDealLost: (id: string, reason: Deal['lossReason']) => MaybePromise<void | boolean>;
  deleteDeal: (id: string) => MaybePromise<void | boolean>;

  // Task & Meeting Actions
  addTask: (task: Omit<Task, 'id'>) => MaybePromise<TaskSaveResult>;
  updateTask: (id: string, updates: Partial<Task>) => MaybePromise<TaskSaveResult>;
  toggleTaskComplete: (id: string) => MaybePromise<void | boolean>;
  deleteTask: (id: string) => MaybePromise<void | boolean>;
  addMeeting: (mtg: Omit<Meeting, 'id'>) => MaybePromise<void | boolean>;
  logMeetingOutcome: (id: string, outcome: string) => MaybePromise<void | boolean>;

  // Activity & Attachment Actions
  logActivity: (act: Omit<Activity, 'id' | 'timestamp'>) => MaybePromise<void | boolean>;
  uploadAttachment: (
    att: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>
  ) => MaybePromise<{ success: boolean; error?: string }>;
  deleteAttachment: (id: string) => MaybePromise<void | boolean>;

  // Notifications
  markNotificationRead: (id: string) => MaybePromise<void | boolean>;
  markAllNotificationsRead: () => MaybePromise<void | boolean>;

  // Admin & Config Actions
  restoreTrashItem: (id: string) => MaybePromise<void | boolean>;
  permanentDeleteTrashItem: (id: string) => MaybePromise<void | boolean>;
  addCustomField: (field: Omit<CustomField, 'id'>) => MaybePromise<void | boolean>;
  deleteCustomField: (id: string) => MaybePromise<void | boolean>;
  addUser: (user: Omit<User, 'id'> & {password?: string}) => MaybePromise<void | boolean>;
  updateUser: (id: string, updates: Partial<User>) => MaybePromise<void | boolean>;
  deactivateUser: (userId: string, reassignToUserId: string) => MaybePromise<void | boolean>;
  addTeam: (team: Omit<Team, 'id'>) => MaybePromise<void | boolean>;
  updateTeam: (id: string, updates: Partial<Team>) => MaybePromise<void | boolean>;
  addPipeline: (name: string, stages: Omit<DealStage, 'id'>[]) => MaybePromise<void | boolean>;
  updatePipelineStages: (pipelineId: string, stages: DealStage[]) => MaybePromise<void | boolean>;
  runBulkImport: (
    fileName: string,
    policy: 'skip' | 'update' | 'create_anyway',
    sampleRowsCount?: number
  ) => MaybePromise<ImportJob | false>;
  toggleAutomation: (id: string) => MaybePromise<void | boolean>;
  addAutomation: (rule: Omit<AutomationRule, 'id' | 'createdBy'>) => MaybePromise<void | boolean>;
}

export const CRMContext = createContext<CRMContextType | undefined>(undefined);
