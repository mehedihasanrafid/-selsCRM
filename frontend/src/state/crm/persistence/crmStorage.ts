import {
  User,
  Team,
  Pipeline,
  Lead,
  Contact,
  Company,
  Deal,
  Task,
  Meeting,
  Activity,
  Attachment,
  CustomField,
  AutomationRule,
  AuditLogItem,
  TrashItem,
  ImportJob,
  Notification,
} from '../../../types';

export const STORAGE_PREFIX = 'salesdesk_v2_';

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveCRMStateToStorage(state: {
  leads: Lead[];
  deals: Deal[];
  contacts: Contact[];
  companies: Company[];
  tasks: Task[];
  meetings: Meeting[];
  activities: Activity[];
  users: User[];
  teams: Team[];
  pipelines: Pipeline[];
  customFields: CustomField[];
  trashItems: TrashItem[];
}) {
  try {
    localStorage.setItem(STORAGE_PREFIX + 'leads', JSON.stringify(state.leads));
    localStorage.setItem(STORAGE_PREFIX + 'deals', JSON.stringify(state.deals));
    localStorage.setItem(STORAGE_PREFIX + 'contacts', JSON.stringify(state.contacts));
    localStorage.setItem(STORAGE_PREFIX + 'companies', JSON.stringify(state.companies));
    localStorage.setItem(STORAGE_PREFIX + 'tasks', JSON.stringify(state.tasks));
    localStorage.setItem(STORAGE_PREFIX + 'meetings', JSON.stringify(state.meetings));
    localStorage.setItem(STORAGE_PREFIX + 'activities', JSON.stringify(state.activities));
    localStorage.setItem(STORAGE_PREFIX + 'users', JSON.stringify(state.users));
    localStorage.setItem(STORAGE_PREFIX + 'teams', JSON.stringify(state.teams));
    localStorage.setItem(STORAGE_PREFIX + 'pipelines', JSON.stringify(state.pipelines));
    localStorage.setItem(STORAGE_PREFIX + 'customFields', JSON.stringify(state.customFields));
    localStorage.setItem(STORAGE_PREFIX + 'trashItems', JSON.stringify(state.trashItems));
  } catch {
    // ignore storage quota errors
  }
}

export function clearCRMStorage() {
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith(STORAGE_PREFIX)) localStorage.removeItem(k);
  });
}

export function downloadDatabaseSeedJSON(tables: {
  users: User[];
  teams: Team[];
  pipelines: Pipeline[];
  leads: Lead[];
  contacts: Contact[];
  companies: Company[];
  deals: Deal[];
  tasks: Task[];
  meetings: Meeting[];
  activities: Activity[];
  attachments: Attachment[];
  custom_fields: CustomField[];
  automation_rules: AutomationRule[];
  audit_logs: AuditLogItem[];
  trash_items: TrashItem[];
}) {
  const payload = {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    timezone: 'Asia/Dhaka',
    currency: 'BDT',
    tables,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'salesdesk_crm_db_seed.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const INITIAL_TRASH_ITEMS: TrashItem[] = [
  {
    id: 'trash-demo-1',
    entityType: 'lead',
    recordData: {
      id: 'lead-del-1',
      name: 'Kamrul Hasan',
      company: 'Padma Agro Ltd.',
      phone: '01788-112244',
      email: 'kamrul@padmaagro.com',
      source: 'Cold Call',
      status: 'Unqualified',
      unqualifiedReason: 'No Response',
      ownerId: 'u-3',
      ownerName: 'Rafiq Ahmed',
      created: '2026-11-05T11:00:00',
    },
    title: 'Kamrul Hasan (Padma Agro Ltd.)',
    deletedAt: '2026-11-16T14:20:00',
    deletedBy: 'Farhad Islam',
    daysRemaining: 28,
  },
];

export const INITIAL_IMPORT_JOBS: ImportJob[] = [
  {
    id: 'job-1',
    fileName: 'leads_basis_expo_2026.csv',
    startedAt: 'Nov 17, 2026, 2:00 PM',
    status: 'completed',
    policy: 'skip',
    totalRows: 540,
    importedRows: 512,
    updatedRows: 20,
    skippedRows: 6,
    failedRows: 2,
    errors: [
      {
        row: 44,
        reason: 'Invalid BD phone format',
        rawData: 'Rahim,ABC Corp,12345,rahim@abc.com',
      },
      {
        row: 198,
        reason: 'Missing required Name & Company',
        rawData: ',,01711000000,test@mail.com',
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 'n-1',
    title: 'New lead assigned to you',
    message: 'Apex Industries Ltd. (Tanvir Hasan) assigned by Farhad Islam.',
    timestamp: '10 min ago',
    read: false,
    type: 'assignment',
    link: '/leads/lead-1',
  },
  {
    id: 'n-2',
    title: 'Task reminder (30 min before due)',
    message: 'Follow up with Skyline Group is due in 30 minutes.',
    timestamp: '25 min ago',
    read: false,
    type: 'reminder',
    link: '/my-day',
  },
  {
    id: 'n-3',
    title: 'You were mentioned',
    message: '@farhad in a note on Apex ERP Implementation: "Please approve 5% SLA discount."',
    timestamp: '2 hours ago',
    read: false,
    type: 'mention',
    link: '/deals/deal-1',
  },
  {
    id: 'n-4',
    title: 'Deal stage changed',
    message: 'GreenTech IT Infrastructure moved to Proposal Sent (৳ 15,00,000).',
    timestamp: 'Yesterday',
    read: true,
    type: 'system',
    link: '/deals/deal-5',
  },
];
