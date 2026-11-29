export type UserRole = 'admin' | 'manager' | 'executive';

export interface User {
  version?: number;
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  teamId: string;
  teamName: string;
  status: 'active' | 'deactivated';
  targetThisMonth: number;
  achievedThisMonth?: number;
  phone?: string;
  designation?: string;
}

export interface Team {
  version?: number;
  id: string;
  name: string;
  managerId: string;
  managerName: string;
  memberIds: string[];
  totalTarget: number;
  achievedValue?: number;
  newLeadsCount?: number;
  wonDealsCount?: number;
}

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Unqualified';
export type LeadSource =
  | 'Website'
  | 'Facebook Ads'
  | 'Referral'
  | 'Trade Fair'
  | 'Cold Call'
  | 'LinkedIn'
  | 'Partner'
  | 'Other';
export type LossOrUnqualifyReason =
  | 'Price'
  | 'Competitor'
  | 'No Budget'
  | 'No Response'
  | 'Other';

export interface Lead {
  id: string;
  name: string;
  company: string;
  designation?: string;
  phone: string;
  email: string;
  source: LeadSource;
  status: LeadStatus;
  leadScore?: number; // 0 - 100
  estimatedBudget?: number; // BDT
  estimatedBudgetDecimal?: string; // Exact DECIMAL(18,2) representation from API
  ownerId: string;
  ownerName: string;
  created: string;
  lastContacted?: string;
  unqualifiedReason?: LossOrUnqualifyReason;
  tags?: string[];
  notes?: string;
  customFields?: Record<string, any>;
  convertedAt?: string;
  version?: number;
}

export interface Contact {
  version?: number;
  id: string;
  name: string;
  phone: string;
  email: string;
  companyId?: string;
  companyName: string;
  designation?: string;
  department?: string;
  relationshipRole?: 'Decision Maker' | 'Champion' | 'Technical Evaluator' | 'Financial Buyer' | 'Stakeholder';
  tags: string[];
  ownerId: string;
  ownerName: string;
  created: string;
  lastContacted?: string;
  notes?: string;
  customFields?: Record<string, any>;
}

export interface Company {
  version?: number;
  id: string;
  name: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  industry: string;
  accountTier?: 'Enterprise' | 'Mid-Market' | 'SMB';
  employeeCount?: string;
  annualRevenueBDT?: number;
  ownerId: string;
  ownerName: string;
  contactsCount: number;
  dealsCount: number;
  openDealsValue?: number;
  created: string;
  notes?: string;
  customFields?: Record<string, any>;
}

export interface DealStage {
  id: string;
  name: string;
  color: string;
  order: number;
  probability?: number; // 0 - 100%
  isWon?: boolean;
  isLost?: boolean;
}

export interface Pipeline {
  version?: number;
  id: string;
  name: string;
  isDefault: boolean;
  stages: DealStage[];
}

export interface Deal {
  id: string;
  title: string;
  pipelineId: string;
  stageId: string;
  companyId: string;
  companyName: string;
  contactId: string;
  contactName: string;
  value: number; // in BDT
  valueDecimal?: string; // Exact DECIMAL(18,2) representation from API
  probability?: number; // 0 - 100
  priority?: 'high' | 'medium' | 'low';
  healthStatus?: 'on_track' | 'at_risk' | 'stagnant';
  expectedClose: string;
  ownerId: string;
  ownerName: string;
  created: string;
  lossReason?: LossOrUnqualifyReason;
  closedAt?: string;
  tags?: string[];
  notes?: string;
  customFields?: Record<string, any>;
  stageHistory?: {
    stageId: string;
    stageName: string;
    changedAt: string;
    changedBy: string;
  }[];
  version?: number;
}

export interface TaskSaveResult { success: boolean; error?: string }

export interface Task {
  version?: number;
  id: string;
  title: string;
  description?: string;
  dueTime: string;
  dueDate: string;
  status: 'pending' | 'completed' | 'overdue';
  priority: 'low' | 'medium' | 'high';
  type: 'call' | 'meeting' | 'email' | 'follow-up' | 'other';
  assigneeId: string;
  assigneeName: string;
  relatedRecord?: {
    type: 'lead' | 'deal' | 'contact' | 'company';
    id: string;
    title: string;
  };
}

export interface Meeting {
  version?: number;
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  attendeeName: string;
  companyName: string;
  ownerId: string;
  ownerName: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  outcome?: string;
  relatedRecord?: {
    type: 'lead' | 'deal' | 'contact' | 'company';
    id: string;
    title: string;
  };
}

export interface Attachment {
  id: string;
  contentBase64?: string;
  downloadUrl?: string;
  fileName: string;
  fileSize: number; // bytes, max 10MB
  fileType: string;
  uploadedBy: string;
  uploadedAt: string;
  entityType: 'deal' | 'company' | 'lead';
  entityId: string;
}

export interface Activity {
  id: string;
  type: 'call' | 'meeting' | 'email' | 'note' | 'stage_change' | 'lead_created';
  title: string;
  description: string;
  actorId: string;
  actorName: string;
  timestamp: string;
  callOutcome?: string;
  relatedRecord: {
    type: 'lead' | 'deal' | 'contact' | 'company';
    id: string;
    title: string;
  };
  metadata?: Record<string, any>;
}

export interface CustomField {
  id: string;
  entityType: 'lead' | 'contact' | 'company' | 'deal';
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'dropdown' | 'checkbox';
  required: boolean;
  options?: string[];
}

export interface AutomationRule {
  id: string;
  name: string;
  entityType: 'lead' | 'deal' | 'task';
  whenTrigger: string;
  ifCondition: string;
  thenAction: string;
  enabled: boolean;
  createdBy: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  action:
    | 'create'
    | 'update'
    | 'delete'
    | 'restore'
    | 'reassign'
    | 'stage_change'
    | 'merge';
  fieldChanged?: string;
  oldValue?: string;
  newValue?: string;
}

export interface TrashItem {
  id: string;
  entityType: 'lead' | 'contact' | 'company' | 'deal';
  recordData: any;
  title: string;
  deletedAt: string;
  deletedBy: string;
  daysRemaining: number;
}

export interface ImportJob {
  id: string;
  fileName: string;
  startedAt: string;
  status: 'completed' | 'processing' | 'failed';
  policy: 'skip' | 'update' | 'create_anyway';
  totalRows: number;
  importedRows: number;
  updatedRows: number;
  skippedRows: number;
  failedRows: number;
  errors?: { row: number; reason: string; rawData: string }[];
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'mention' | 'assignment' | 'reminder' | 'system';
  link?: string;
}

export interface DuplicateMatch {
  entityType: 'Lead' | 'Contact';
  id: string;
  name: string;
  company: string;
  matchedField: 'phone' | 'email';
  matchedValue: string;
  ownerName: string;
  redacted?: boolean;
}
