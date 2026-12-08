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
  isAuthenticated: boolean;
  login: (email: string, role?: UserRole) => boolean;
  logout: () => void;
  currentUser: User;
  setCurrentUser: (u: User) => void;
  switchRole: (role: UserRole) => void;
  scopeMode: 'all' | 'role_strict';
  setScopeMode: (mode: 'all' | 'role_strict') => void;
  resetSeedData: () => void;
  exportDatabaseSeedJSON: () => void;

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
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;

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
  ) => LeadSaveResult;
  updateLead: (id: string, updates: Partial<Lead>) => LeadSaveResult;
  deleteLead: (id: string) => void;
  qualifyLead: (id: string) => void;
  unqualifyLead: (id: string, reason: Lead['unqualifiedReason']) => void;
  reassignLead: (id: string, newOwnerId: string) => void;
  convertLead: (
    id: string,
    options: {
      createContact: boolean;
      createCompany: boolean;
      createDeal: boolean;
      dealTitle?: string;
      dealValue?: number;
      pipelineId?: string;
    }
  ) => { contactId?: string; companyId?: string; dealId?: string };

  // Contact & Company Actions
  addContact: (contact: Omit<Contact, 'id' | 'created'>) => Contact;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  mergeContacts: (
    primaryId: string,
    secondaryId: string,
    survivingData: Partial<Contact>
  ) => void;

  addCompany: (
    company: Omit<Company, 'id' | 'created' | 'contactsCount' | 'dealsCount'>
  ) => Company;
  updateCompany: (id: string, updates: Partial<Company>) => void;
  deleteCompany: (id: string) => void;

  // Deal Actions
  addDeal: (deal: Omit<Deal, 'id' | 'created'>) => Deal;
  updateDeal: (id: string, updates: Partial<Deal>) => void;
  moveDealStage: (id: string, newStageId: string) => { success: boolean; error?: string };
  markDealWon: (id: string) => void;
  markDealLost: (id: string, reason: Deal['lossReason']) => void;
  deleteDeal: (id: string) => void;

  // Task & Meeting Actions
  addTask: (task: Omit<Task, 'id'>) => TaskSaveResult;
  updateTask: (id: string, updates: Partial<Task>) => TaskSaveResult;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  addMeeting: (mtg: Omit<Meeting, 'id'>) => void;
  logMeetingOutcome: (id: string, outcome: string) => void;

  // Activity & Attachment Actions
  logActivity: (act: Omit<Activity, 'id' | 'timestamp'>) => void;
  uploadAttachment: (
    att: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>
  ) => { success: boolean; error?: string };
  deleteAttachment: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Admin & Config Actions
  restoreTrashItem: (id: string) => void;
  permanentDeleteTrashItem: (id: string) => void;
  addCustomField: (field: Omit<CustomField, 'id'>) => void;
  deleteCustomField: (id: string) => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deactivateUser: (userId: string, reassignToUserId: string) => void;
  addTeam: (team: Omit<Team, 'id'>) => void;
  updateTeam: (id: string, updates: Partial<Team>) => void;
  addPipeline: (name: string, stages: Omit<DealStage, 'id'>[]) => void;
  updatePipelineStages: (pipelineId: string, stages: DealStage[]) => void;
  runBulkImport: (
    fileName: string,
    policy: 'skip' | 'update' | 'create_anyway',
    sampleRowsCount?: number
  ) => ImportJob;
  toggleAutomation: (id: string) => void;
  addAutomation: (rule: Omit<AutomationRule, 'id' | 'createdBy'>) => void;
}

export const CRMContext = createContext<CRMContextType | undefined>(undefined);
