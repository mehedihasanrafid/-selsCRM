import fs from 'node:fs';
import path from 'node:path';
import { getPool, closePool, executeSql, queryOne } from '../src/core/database';
import { runMigrations } from '../src/core/migrate';
import { hashPasswordSync } from '../src/utils/crypto';
import { normalizeBDPhone, normalizeEmail } from '../src/utils/identity';
import { dhakaDateAndTimeToUtc, normalizeDecimalString } from '../src/utils/datesAndMoney';
import { buildXlsxBuffer } from '../src/integrations/spreadsheetParser';
import { getStorageDirectory } from '../src/integrations/storageAdapter';

// Import canonical frontend seed data for the core named personas & demonstration records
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
} from './fixtures.json';

const DEFAULT_DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Password123!';

// 13 additional Dhaka B2B sales representatives to bring the total from 12 to 25 users across 3 teams
const EXTRA_SALES_USERS = [
  { id: 'u-13', name: 'Mahbub Alam', email: 'mahbub@salesdesk.com', role: 'executive', teamId: 'team-alpha', teamName: 'Team Alpha', status: 'active', targetThisMonth: 1100000, phone: '01711-550013', designation: 'Enterprise Account Executive' },
  { id: 'u-14', name: 'Sharmin Sultana', email: 'sharmin@salesdesk.com', role: 'executive', teamId: 'team-alpha', teamName: 'Team Alpha', status: 'active', targetThisMonth: 950000, phone: '01711-550014', designation: 'Account Executive' },
  { id: 'u-15', name: 'Zahidul Haque', email: 'zahid@salesdesk.com', role: 'executive', teamId: 'team-alpha', teamName: 'Team Alpha', status: 'active', targetThisMonth: 900000, phone: '01711-550015', designation: 'B2B Solutions Rep' },
  { id: 'u-16', name: 'Nadia Afrin', email: 'nadia@salesdesk.com', role: 'executive', teamId: 'team-alpha', teamName: 'Team Alpha', status: 'active', targetThisMonth: 850000, phone: '01711-550016', designation: 'Business Development Rep' },
  { id: 'u-17', name: 'kamal Uddin', email: 'kamal@salesdesk.com', role: 'executive', teamId: 'team-bravo', teamName: 'Team Bravo', status: 'active', targetThisMonth: 1050000, phone: '01712-550017', designation: 'Cloud Infrastructure Rep' },
  { id: 'u-18', name: 'Taslima Begum', email: 'taslima@salesdesk.com', role: 'executive', teamId: 'team-bravo', teamName: 'Team Bravo', status: 'active', targetThisMonth: 950000, phone: '01712-550018', designation: 'Account Executive' },
  { id: 'u-19', name: 'Ashraful Islam', email: 'ashraf@salesdesk.com', role: 'executive', teamId: 'team-bravo', teamName: 'Team Bravo', status: 'active', targetThisMonth: 900000, phone: '01712-550019', designation: 'Mid-Market Sales Rep' },
  { id: 'u-20', name: 'Laila Arjumand', email: 'laila@salesdesk.com', role: 'executive', teamId: 'team-bravo', teamName: 'Team Bravo', status: 'active', targetThisMonth: 850000, phone: '01712-550020', designation: 'Business Development Rep' },
  { id: 'u-21', name: 'Sajjad Hossain', email: 'sajjad@salesdesk.com', role: 'executive', teamId: 'team-bravo', teamName: 'Team Bravo', status: 'active', targetThisMonth: 800000, phone: '01712-550021', designation: 'Inside Sales Rep' },
  { id: 'u-22', name: 'Meherab Hossain', email: 'meherab@salesdesk.com', role: 'executive', teamId: 'team-charlie', teamName: 'Team Charlie', status: 'active', targetThisMonth: 900000, phone: '01713-550022', designation: 'AMC & Support Specialist' },
  { id: 'u-23', name: 'Farzana Yasmin', email: 'farzana@salesdesk.com', role: 'executive', teamId: 'team-charlie', teamName: 'Team Charlie', status: 'active', targetThisMonth: 850000, phone: '01713-550023', designation: 'Account Executive' },
  { id: 'u-24', name: 'Rashedul Alam', email: 'rashed@salesdesk.com', role: 'executive', teamId: 'team-charlie', teamName: 'Team Charlie', status: 'active', targetThisMonth: 800000, phone: '01713-550024', designation: 'SMB Sales Executive' },
  { id: 'u-25', name: 'Tania Sultana', email: 'tania@salesdesk.com', role: 'executive', teamId: 'team-charlie', teamName: 'Team Charlie', status: 'active', targetThisMonth: 750000, phone: '01713-550025', designation: 'Business Development Rep' },
] as const;

const B2B_FIRST_NAMES = [
  'Tanvir', 'Nusrat', 'Arif', 'Sadia', 'Mahmudur', 'Farhana', 'Tariqul', 'Shafiqul',
  'Rezaul', 'Kamrun', 'Ashfaq', 'Monirul', 'Rubaiyat', 'Habibur', 'Nabila', 'Tanjina',
  'Mizanur', 'Hasina', 'Ziaur', 'humayun', 'Sabrina', 'Ehsanul', 'Tahmina', 'Mostafa',
];
const B2B_LAST_NAMES = [
  'Hasan', 'Jahan', 'Chowdhury', 'Rahman', 'Yeasmin', 'Islam', 'Alam', 'Karim',
  'Nahar', 'Kabir', 'Hossain', 'Akter', 'Ahmed', 'Uddin', 'Sarker', 'Bhuiyan',
];
const B2B_COMPANIES = [
  'Apex Industries', 'Skyline Group', 'GreenTech Solutions', 'Datacore Systems',
  'City Bank PLC', 'NovoTech Ltd.', 'Meghna Textiles', 'Square Pharmaceuticals',
  'Walton Hi-Tech', 'PRAN-RFL Group', 'bKash Limited', 'Chaldal Logistics',
  'Pathao Enterprise', 'Summit Communications', 'Beximco Textiles', 'ACI Limited',
  'Bashundhara Industrial', 'Transcom Beverages', 'Grameenphone Enterprise', 'Robi Axiata',
];
const B2B_SOURCES = [
  'Website', 'Facebook Ads', 'Referral', 'Trade Fair', 'Cold Call', 'LinkedIn', 'Partner', 'Other',
] as const;
const B2B_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified'] as const;
const B2B_INDUSTRIES = [
  'Manufacturing', 'Garments/RMG', 'Software/IT', 'Banking', 'Healthcare', 'FMCG', 'Telecom',
] as const;

export async function seedDatabase(options: { syntheticLeadsCount?: number; onlyIfEmpty?: boolean } = {}) {
  if (process.env.NODE_ENV === 'production' || !options.onlyIfEmpty && !/^salesdesk_test_[a-zA-Z0-9_]+$/.test(process.env.DB_NAME || '') && process.env.ALLOW_DEVELOPMENT_RESET !== 'I_UNDERSTAND_THIS_ERASES_DATA') {
    throw new Error('Refusing destructive seed. Use an isolated salesdesk_test_* database, or explicitly authorize a development reset.');
  }
  const syntheticLeadsCount =
    options.syntheticLeadsCount ?? Number(process.env.SEED_LEAD_COUNT || 10000);

  await runMigrations();
  const pool = getPool();
  if (options.onlyIfEmpty) {
    const existing = await queryOne<any>(pool,'SELECT COUNT(*) AS count FROM users');
    if (Number(existing?.count)) throw new Error('Refusing to seed a populated database.');
  }
  const passwordHash = hashPasswordSync(DEFAULT_DEMO_PASSWORD);

  // Clear existing data in reverse dependency order for a deterministic seed run
  const tablesToTruncate = [
    'automation_executions',
    'automation_rules',
    'captured_emails',
    'idempotency_keys',
    'outbox_events',
    'export_jobs',
    'import_rows',
    'import_jobs',
    'audit_logs',
    'notifications',
    'attachments',
    'meetings',
    'task_reminder_deliveries',
    'tasks',
    'activity_mentions',
    'activities',
    'custom_field_values',
    'custom_field_definitions',
    'leads',
    'deal_stage_history',
    'deals',
    'pipeline_stages',
    'pipelines',
    'contact_merges',
    'contacts',
    'companies',
    'identity_registry',
    'canonical_persons',
    'monthly_sales_targets',
    'user_sessions',
    'users',
    'teams',
  ];

  const conn = await pool.getConnection();
  try {
    if (!options.onlyIfEmpty) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const tbl of tablesToTruncate) {
      await conn.query(`TRUNCATE TABLE \`${tbl}\``);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    }
  } finally {
    conn.release();
  }

  // 1. Seed 3 Teams
  for (const t of SEED_TEAMS) {
    await executeSql(
      pool,
      `INSERT INTO teams (id, name, manager_id, round_robin_cursor, version)
       VALUES (?, ?, ?, 0, 1)`,
      [t.id, t.name, t.managerId]
    );
  }

  // 2. Seed 25 Users across 3 Teams + Historical Monthly Sales Targets (2026-10 and 2026-11)
  const allUsers = [
    ...SEED_USERS,
    ...EXTRA_SALES_USERS.map((u) => ({
      ...u,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
    })),
  ];

  for (const u of allUsers) {
    await executeSql(
      pool,
      `INSERT INTO users
        (id, name, email, password_hash, avatar, role, team_id, status, phone, designation, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        u.id,
        u.name,
        u.email.toLowerCase(),
        passwordHash,
        u.avatar,
        u.role,
        u.teamId,
        u.status,
        u.phone ? normalizeBDPhone(u.phone) : null,
        u.designation || null,
      ]
    );

    // Seed historical targets for 2026-10 (Last Month) and 2026-11 (This Month)
    for (const [mIdx, monthKey] of ['2026-10', '2026-11'].entries()) {
      const amt = mIdx === 0 ? Math.round(u.targetThisMonth * 0.9) : u.targetThisMonth;
      await executeSql(
        pool,
        `INSERT INTO monthly_sales_targets
          (id, user_id, team_id, target_month, target_amount_bdt, set_by_id, version)
         VALUES (?, ?, ?, ?, ?, 'u-admin', 1)`,
        [
          `tgt-${u.id}-${monthKey}`,
          u.id,
          u.teamId,
          monthKey,
          normalizeDecimalString(amt),
        ]
      );
    }
  }

  // 3. Seed 3 Pipelines & 17 Stages
  for (const p of SEED_PIPELINES) {
    await executeSql(
      pool,
      `INSERT INTO pipelines (id, name, is_default, is_archived, version)
       VALUES (?, ?, ?, 0, 1)`,
      [p.id, p.name, p.isDefault ? 1 : 0]
    );
    for (const s of p.stages) {
      await executeSql(
        pool,
        `INSERT INTO pipeline_stages
          (id, pipeline_id, name, color, stage_order, probability, is_won, is_lost)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          p.id,
          s.name,
          s.color,
          s.order,
          s.probability ?? (s.isWon ? 100 : s.isLost ? 0 : 25),
          s.isWon ? 1 : 0,
          s.isLost ? 1 : 0,
        ]
      );
    }
  }

  // 4. Seed Custom Field Definitions
  for (const cf of SEED_CUSTOM_FIELDS) {
    await executeSql(
      pool,
      `INSERT INTO custom_field_definitions
        (id, entity_type, field_key, label, field_type, is_required, options_json, is_archived)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        cf.id,
        cf.entityType,
        cf.name,
        cf.label,
        cf.type,
        cf.required ? 1 : 0,
        cf.options ? JSON.stringify(cf.options) : null,
      ]
    );
  }

  // 5. Seed Companies
  for (const comp of SEED_COMPANIES) {
    await executeSql(
      pool,
      `INSERT INTO companies
        (id, name, phone, email, website, address, industry, account_tier,
         employee_count, annual_revenue_bdt, owner_id, custom_fields_json, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        comp.id,
        comp.name,
        normalizeBDPhone(comp.phone),
        comp.email,
        comp.website,
        comp.address,
        comp.industry,
        comp.accountTier || 'Enterprise',
        comp.employeeCount || '250+',
        comp.annualRevenueBDT ? normalizeDecimalString(comp.annualRevenueBDT) : null,
        comp.ownerId,
        JSON.stringify(comp.customFields || {}),
        new Date(`${comp.created}+06:00`),
      ]
    );
  }

  // 6. Seed Contacts (with distinct non-conflicting +88015XXXXXXXX phone & contact.email identities)
  for (const [idx, cnt] of SEED_CONTACTS.entries()) {
    const personId = `person-cnt-${cnt.id}`;
    // Give contacts a distinct +88015XXXXXXXX phone & contact+id email if their seed phone/email overlapped with unconverted leads in SEED_LEADS
    const distinctPhone = `+880150000${String(idx + 1).padStart(4, '0')}`;
    const distinctEmail = `contact.${cnt.id}@${cnt.email.split('@')[1] || 'company.bd'}`;

    await executeSql(
      pool,
      `INSERT INTO canonical_persons (id, primary_name) VALUES (?, ?)`,
      [personId, cnt.name]
    );
    await executeSql(
      pool,
      `INSERT INTO identity_registry
        (id, canonical_person_id, identity_type, normalized_value, display_value, active_contact_id)
       VALUES
        (?, ?, 'PHONE', ?, ?, ?),
        (?, ?, 'EMAIL', ?, ?, ?)`,
      [
        `idreg-cp-${cnt.id}`,
        personId,
        distinctPhone,
        distinctPhone,
        cnt.id,
        `idreg-ce-${cnt.id}`,
        personId,
        distinctEmail,
        distinctEmail,
        cnt.id,
      ]
    );

    await executeSql(
      pool,
      `INSERT INTO contacts
        (id, canonical_person_id, name, phone, email, company_id, company_name,
         designation, department, relationship_role, tags_json, owner_id, notes,
         custom_fields_json, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', 1, ?)`,
      [
        cnt.id,
        personId,
        cnt.name,
        distinctPhone,
        distinctEmail,
        cnt.companyId || null,
        cnt.companyName,
        cnt.designation || null,
        cnt.department || null,
        cnt.relationshipRole || 'Decision Maker',
        JSON.stringify(cnt.tags || []),
        cnt.ownerId,
        cnt.notes || null,
        new Date(`${cnt.created}+06:00`),
      ]
    );
  }

  // 7. Seed 18 Deals & Deal Stage History
  for (const [dIdx, d] of SEED_DEALS.entries()) {
    const stageMeta = SEED_PIPELINES.flatMap((p) => p.stages).find((s) => s.id === d.stageId);
    const isClosed = Boolean(stageMeta?.isWon || stageMeta?.isLost);
    const ownerUser = allUsers.find((u) => u.id === d.ownerId);
    const valDec = normalizeDecimalString(d.value);
    const closedAtDate = d.closedAt ? new Date(`${d.closedAt}+06:00`) : isClosed ? new Date('2026-11-15T10:00:00Z') : null;
    const originSource = B2B_SOURCES[dIdx % 5];

    await executeSql(
      pool,
      `INSERT INTO deals
        (id, title, pipeline_id, stage_id, company_id, company_name, contact_id, contact_name,
         value, probability, priority, health_status, expected_close, owner_id,
         loss_reason, closed_at, closed_owner_id, closed_team_id, closed_value_bdt,
         origin_source, tags_json, custom_fields_json, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        d.id,
        d.title,
        d.pipelineId,
        d.stageId,
        d.companyId || null,
        d.companyName,
        d.contactId || null,
        d.contactName,
        valDec,
        d.probability ?? 50,
        d.priority || 'high',
        d.healthStatus || 'on_track',
        d.expectedClose,
        d.ownerId,
        d.lossReason || null,
        closedAtDate,
        isClosed ? d.ownerId : null,
        isClosed ? ownerUser?.teamId || 'team-alpha' : null,
        isClosed ? valDec : null,
        originSource,
        JSON.stringify(d.tags || []),
        JSON.stringify(d.customFields || {}),
        new Date(`${d.created}+06:00`),
      ]
    );

    const historyEntries =
      d.stageHistory && d.stageHistory.length > 0
        ? d.stageHistory
        : [
            {
              stageId: d.stageId,
              stageName: stageMeta?.name || d.stageId,
              changedAt: d.closedAt || d.created,
              changedBy: d.ownerName,
            },
          ];

    for (const [hIdx, sh] of historyEntries.entries()) {
      await executeSql(
        pool,
        `INSERT INTO deal_stage_history
          (id, deal_id, from_stage_id, from_stage_name, to_stage_id, to_stage_name,
           changed_by_id, changed_by_name, reason, changed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `dsh-${d.id}-${hIdx + 1}`,
          d.id,
          hIdx > 0 ? historyEntries[hIdx - 1].stageId : null,
          hIdx > 0 ? historyEntries[hIdx - 1].stageName : null,
          sh.stageId,
          sh.stageName,
          d.ownerId,
          sh.changedBy,
          d.lossReason || null,
          new Date(`${sh.changedAt}+06:00`),
        ]
      );
    }
  }

  // 8. Seed Core Named Leads (18 leads from SEED_LEADS)
  for (const l of SEED_LEADS) {
    const personId = `person-${l.id}`;
    const normPhone = normalizeBDPhone(l.phone);
    const normEmail = normalizeEmail(l.email);

    await executeSql(
      pool,
      `INSERT INTO canonical_persons (id, primary_name) VALUES (?, ?)`,
      [personId, l.name]
    );
    await executeSql(
      pool,
      `INSERT INTO identity_registry
        (id, canonical_person_id, identity_type, normalized_value, display_value, active_lead_id)
       VALUES
        (?, ?, 'PHONE', ?, ?, ?),
        (?, ?, 'EMAIL', ?, ?, ?)`,
      [
        `idreg-lp-${l.id}`,
        personId,
        normPhone,
        normPhone,
        l.id,
        `idreg-le-${l.id}`,
        personId,
        normEmail,
        normEmail,
        l.id,
      ]
    );

    await executeSql(
      pool,
      `INSERT INTO leads
        (id, canonical_person_id, name, company, designation, phone, email,
         source, status, lead_score, estimated_budget, unqualified_reason,
         owner_id, tags_json, notes, custom_fields_json, last_contacted_at, last_activity_at, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3), NOW(3), 1, ?)`,
      [
        l.id,
        personId,
        l.name,
        l.company,
        l.designation || null,
        normPhone,
        normEmail,
        l.source,
        l.status,
        l.leadScore ?? 75,
        normalizeDecimalString(l.estimatedBudget ?? 0),
        l.unqualifiedReason || null,
        l.ownerId,
        JSON.stringify(l.tags || []),
        l.notes || null,
        JSON.stringify(l.customFields || {}),
        new Date(`${l.created}+06:00`),
      ]
    );
  }

  // 9. Seed Soft-Deleted Trash Lead (lead-del-1)
  {
    const trashPersonId = 'person-lead-del-1';
    const trashPhone = '+8801788112244';
    const trashEmail = 'kamrul@padmaagro.com';
    const deletedAt = new Date(Date.now() - 2 * 24 * 3600 * 1000);
    const trashedUntil = new Date(deletedAt.getTime() + 30 * 24 * 3600 * 1000);

    await executeSql(
      pool,
      `INSERT INTO canonical_persons (id, primary_name) VALUES (?, 'Kamrul Hasan')`,
      [trashPersonId]
    );
    await executeSql(
      pool,
      `INSERT INTO identity_registry
        (id, canonical_person_id, identity_type, normalized_value, display_value, trashed_until)
       VALUES
        ('idreg-del-p1', ?, 'PHONE', ?, ?, ?),
        ('idreg-del-e1', ?, 'EMAIL', ?, ?, ?)`,
      [
        trashPersonId,
        trashPhone,
        trashPhone,
        trashedUntil,
        trashPersonId,
        trashEmail,
        trashEmail,
        trashedUntil,
      ]
    );
    await executeSql(
      pool,
      `INSERT INTO leads
        (id, canonical_person_id, name, company, phone, email, source, status,
         unqualified_reason, owner_id, tags_json, custom_fields_json, deleted_at, deleted_by_id, version, created_at)
       VALUES ('lead-del-1', ?, 'Kamrul Hasan', 'Padma Agro Ltd.', ?, ?, 'Cold Call', 'Unqualified',
               'No Response', 'u-3', '[]', '{}', ?, 'u-1', 1, '2026-11-05 05:00:00')`,
      [trashPersonId, trashPhone, trashEmail, deletedAt]
    );
  }

  // 10. Batch-Insert 10,000+ (or 100,000) Synthetic Realistic Leads with Non-Conflicting +880 Identities
  const activeSalesOwners = allUsers.filter((u) => u.status === 'active' && u.role !== 'admin');
  const BATCH_SIZE = 1000;

  for (let start = 1; start <= syntheticLeadsCount; start += BATCH_SIZE) {
    const end = Math.min(syntheticLeadsCount, start + BATCH_SIZE - 1);
    const personValues: any[] = [];
    const personPlaceholders: string[] = [];
    const regValues: any[] = [];
    const regPlaceholders: string[] = [];
    const leadValues: any[] = [];
    const leadPlaceholders: string[] = [];

    for (let i = start; i <= end; i++) {
      const leadId = `lead-syn-${i}`;
      const personId = `person-syn-${i}`;
      const firstName = B2B_FIRST_NAMES[i % B2B_FIRST_NAMES.length];
      const lastName = B2B_LAST_NAMES[(i * 7) % B2B_LAST_NAMES.length];
      const fullName = `${firstName} ${lastName}`;
      const companyBase = B2B_COMPANIES[(i * 3) % B2B_COMPANIES.length];
      const companyName = `${companyBase} #${(i % 500) + 1}`;
      // Globally unique +88013XXXXXXXX / +88014XXXXXXXX numbers
      const phone = `+88013${String(10000000 + i).slice(-8)}`;
      const email = `prospect.${i}@b2b-dhaka.example.bd`;
      const source = B2B_SOURCES[i % B2B_SOURCES.length];
      const status = B2B_STATUSES[i % B2B_STATUSES.length];
      const unqualifiedReason = status === 'Unqualified' ? 'No Budget' : null;
      const score = 40 + (i % 59);
      const budget = ((i % 25) + 2) * 100000;
      const owner = activeSalesOwners[i % activeSalesOwners.length];
      const industry = B2B_INDUSTRIES[i % B2B_INDUSTRIES.length];
      // Spread created_at over the last 60 days
      const createdAt = new Date(Date.now() - (i % 60) * 24 * 3600 * 1000 - (i % 3600) * 1000);

      personPlaceholders.push('(?, ?)');
      personValues.push(personId, fullName);

      regPlaceholders.push(`(?, ?, 'PHONE', ?, ?, ?)` , `(?, ?, 'EMAIL', ?, ?, ?)`);
      regValues.push(
        `idreg-sp-${i}`,
        personId,
        phone,
        phone,
        leadId,
        `idreg-se-${i}`,
        personId,
        email,
        email,
        leadId
      );

      leadPlaceholders.push(
        '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      leadValues.push(
        leadId,
        personId,
        fullName,
        companyName,
        'Procurement Lead',
        phone,
        email,
        source,
        status,
        score,
        `${budget}.00`,
        unqualifiedReason,
        owner.id,
        JSON.stringify([industry]),
        JSON.stringify({ industry_vertical: industry, company_size_seats: 25 + (i % 200) }),
        createdAt,
        createdAt
      );
    }

    await executeSql(
      pool,
      `INSERT INTO canonical_persons (id, primary_name) VALUES ${personPlaceholders.join(',')}`,
      personValues
    );
    await executeSql(
      pool,
      `INSERT INTO identity_registry
        (id, canonical_person_id, identity_type, normalized_value, display_value, active_lead_id)
       VALUES ${regPlaceholders.join(',')}`,
      regValues
    );
    await executeSql(
      pool,
      `INSERT INTO leads
        (id, canonical_person_id, name, company, designation, phone, email,
         source, status, lead_score, estimated_budget, unqualified_reason,
         owner_id, tags_json, custom_fields_json, last_activity_at, created_at)
       VALUES ${leadPlaceholders.join(',')}`,
      leadValues
    );
  }

  // 11. Seed Tasks
  for (const t of SEED_TASKS) {
    const dueTime = t.dueTime.includes('11:00')
      ? '11:00'
      : t.dueTime.includes('2:30')
      ? '14:30'
      : t.dueTime.includes('3:00')
      ? '15:00'
      : t.dueTime.includes('4:30')
      ? '16:30'
      : t.dueTime.includes('4:00')
      ? '16:00'
      : t.dueTime.includes('5:00')
      ? '17:00'
      : t.dueTime.includes('10:30')
      ? '10:30'
      : '14:00';
    const dueAt = dhakaDateAndTimeToUtc(t.dueDate, dueTime)!;
    const storedStatus = t.status === 'completed' ? 'completed' : 'pending';

    await executeSql(
      pool,
      `INSERT INTO tasks
        (id, title, description, due_date, due_time, due_at, status, completed_at,
         priority, type, assignee_id, entity_type, entity_id, entity_title,
         lead_id, deal_id, schedule_version, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
      [
        t.id,
        t.title,
        t.description || null,
        t.dueDate,
        dueTime,
        dueAt,
        storedStatus,
        storedStatus === 'completed' ? dueAt : null,
        t.priority,
        t.type,
        t.assigneeId,
        t.relatedRecord?.type || null,
        t.relatedRecord?.id || null,
        t.relatedRecord?.title || null,
        t.relatedRecord?.type === 'lead' ? t.relatedRecord.id : null,
        t.relatedRecord?.type === 'deal' ? t.relatedRecord.id : null,
      ]
    );
  }

  // 12. Seed Meetings
  for (const m of SEED_MEETINGS) {
    const startAt = dhakaDateAndTimeToUtc(m.date, m.startTime)!;
    const endAt = dhakaDateAndTimeToUtc(m.date, m.endTime)!;
    await executeSql(
      pool,
      `INSERT INTO meetings
        (id, title, meeting_date, start_time, end_time, start_at, end_at,
         location, attendee_name, company_name, owner_id, status,
         entity_type, entity_id, entity_title, deal_id, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        m.id,
        m.title,
        m.date,
        m.startTime,
        m.endTime,
        startAt,
        endAt,
        m.location,
        m.attendeeName,
        m.companyName,
        m.ownerId,
        m.status,
        m.relatedRecord?.type || null,
        m.relatedRecord?.id || null,
        m.relatedRecord?.title || null,
        m.relatedRecord?.type === 'deal' ? m.relatedRecord.id : null,
      ]
    );
  }

  // 13. Seed Activities
  for (const act of SEED_ACTIVITIES) {
    await executeSql(
      pool,
      `INSERT INTO activities
        (id, type, title, description, actor_id, actor_name, call_outcome,
         entity_type, entity_id, entity_title, lead_id, deal_id, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        act.id,
        act.type,
        act.title,
        act.description,
        act.actorId === 'system' ? null : act.actorId,
        act.actorName,
        act.callOutcome || null,
        act.relatedRecord.type,
        act.relatedRecord.id,
        act.relatedRecord.title,
        act.relatedRecord.type === 'lead' ? act.relatedRecord.id : null,
        act.relatedRecord.type === 'deal' ? act.relatedRecord.id : null,
        new Date(`${act.timestamp} GMT+0600`),
      ]
    );
  }

  // 14. Seed Attachments (with real valid PDF / XLSX files on disk!)
  const storageDir = getStorageDirectory();
  for (const att of SEED_ATTACHMENTS) {
    const storageKey = `seed_${att.id}.bin`;
    const fullPath = path.join(storageDir, storageKey);
    const content = att.fileName.endsWith('.xlsx')
      ? buildXlsxBuffer([
          ['Requirement', 'Module', 'Seats'],
          ['ERP Core', 'Manufacturing & Inventory', '50'],
        ])
      : Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Title (${att.fileName}) >>\nendobj\n%%EOF\n`, 'utf8');
    fs.writeFileSync(fullPath, content);

    await executeSql(
      pool,
      `INSERT INTO attachments
        (id, original_file_name, storage_key, file_size, mime_type, upload_status,
         uploaded_by_id, uploaded_by_name, entity_type, entity_id, lead_id, company_id, deal_id)
       VALUES (?, ?, ?, ?, ?, 'committed', 'u-3', ?, ?, ?, ?, ?, ?)`,
      [
        att.id,
        att.fileName,
        storageKey,
        content.length,
        att.fileType,
        att.uploadedBy,
        att.entityType,
        att.entityId,
        att.entityType === 'lead' ? att.entityId : null,
        att.entityType === 'company' ? att.entityId : null,
        att.entityType === 'deal' ? att.entityId : null,
      ]
    );
  }

  // 15. Seed Structured Automation Rules (including the 3 client examples)
  const structuredAutomations = [
    {
      id: 'auto-1',
      name: 'Website Lead Round-Robin Assignment',
      entityType: 'lead',
      triggerType: 'website_round_robin',
      whenTrigger: 'When a new lead arrives from the website',
      ifCondition: 'Lead Source = Website',
      thenAction: 'Assign it to the next salesperson in round-robin',
      enabled: true,
      createdBy: 'Zahir Ahmed',
    },
    {
      id: 'auto-2',
      name: '3-Day Inactive Lead Alert to Owner & Manager',
      entityType: 'lead',
      triggerType: 'stale_lead_3d',
      whenTrigger: 'If a lead has had no activity for 3 days',
      ifCondition: 'Lead Status in [New, Contacted]',
      thenAction: 'Notify its owner and their manager',
      enabled: true,
      createdBy: 'Zahir Ahmed',
    },
    {
      id: 'auto-3',
      name: 'Proposal Sent 2-Day Follow-up Task',
      entityType: 'deal',
      triggerType: 'deal_proposal_sent',
      whenTrigger: 'When a deal moves to Proposal Sent',
      ifCondition: 'Stage = Proposal Sent',
      thenAction: 'Create a follow-up task due in 2 days',
      enabled: true,
      createdBy: 'Farhad Islam',
    },
    ...SEED_AUTOMATIONS.slice(3).map((a) => ({
      ...a,
      triggerType: 'structured_rule',
    })),
  ];

  for (const auto of structuredAutomations) {
    await executeSql(
      pool,
      `INSERT INTO automation_rules
        (id, name, entity_type, trigger_type, when_trigger, if_condition, then_action,
         enabled, created_by_id, created_by_name, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'u-admin', ?, 1)`,
      [
        auto.id,
        auto.name,
        auto.entityType,
        auto.triggerType,
        auto.whenTrigger,
        auto.ifCondition,
        auto.thenAction,
        auto.enabled ? 1 : 0,
        auto.createdBy,
      ]
    );
  }

  // 16. Seed Audit Logs
  for (const log of SEED_AUDIT_LOGS) {
    await executeSql(
      pool,
      `INSERT INTO audit_logs
        (id, timestamp, actor_id, actor_name, entity_type, entity_id, entity_title,
         action, field_changed, old_value, new_value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id,
        new Date(`${log.timestamp}+06:00`),
        log.actorId,
        log.actorName,
        log.entityType,
        log.entityId,
        log.entityTitle || null,
        log.action,
        log.fieldChanged || null,
        log.oldValue || null,
        log.newValue || null,
      ]
    );
  }

  // 17. Seed Notifications for key demo personas
  const seedNotifs = [
    {
      id: 'n-1',
      recipientId: 'u-3',
      title: 'New lead assigned to you',
      message: 'Apex Industries Ltd. (Tanvir Hasan) assigned by Farhad Islam.',
      type: 'assignment',
      link: '/leads/lead-1',
      read: 0,
    },
    {
      id: 'n-2',
      recipientId: 'u-2',
      title: 'Task reminder (30 min before due)',
      message: 'Follow up with Skyline Group is due in 30 minutes.',
      type: 'reminder',
      link: '/my-day',
      read: 0,
    },
    {
      id: 'n-3',
      recipientId: 'u-1',
      title: 'You were mentioned',
      message: '@farhad in a note on Apex ERP Implementation: "Please approve 5% SLA discount."',
      type: 'mention',
      link: '/deals/deal-1',
      read: 0,
    },
  ];
  for (const n of seedNotifs) {
    await executeSql(
      pool,
      `INSERT INTO notifications
        (id, recipient_id, title, message, type, link, is_read, dedup_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [n.id, n.recipientId, n.title, n.message, n.type, n.link, n.read, `seed_${n.id}`]
    );
  }

  // 18. Repair root salesdesk_crm_db_seed.json with valid strict JSON
  const repairedJsonPath = path.resolve(__dirname, '../../salesdesk_crm_db_seed.json');
  const validSeedPayload = {
    schemaVersion: '2.0.0',
    exportedAt: new Date().toISOString(),
    timezone: 'Asia/Dhaka',
    currency: 'BDT',
    note: 'Validated strict JSON seed generated by server/prisma/seed.ts (repaired corrupted lines 14-39).',
    counts: {
      teams: SEED_TEAMS.length,
      users: allUsers.length,
      coreLeads: SEED_LEADS.length,
      syntheticLeads: syntheticLeadsCount,
      contacts: SEED_CONTACTS.length,
      companies: SEED_COMPANIES.length,
      deals: SEED_DEALS.length,
    },
    tables: {
      teams: SEED_TEAMS,
      users: allUsers,
      pipelines: SEED_PIPELINES,
      leads: SEED_LEADS,
      contacts: SEED_CONTACTS,
      companies: SEED_COMPANIES,
      deals: SEED_DEALS,
      tasks: SEED_TASKS,
      meetings: SEED_MEETINGS,
      activities: SEED_ACTIVITIES,
      custom_fields: SEED_CUSTOM_FIELDS,
      automation_rules: structuredAutomations,
      audit_logs: SEED_AUDIT_LOGS,
    },
  };
  if (process.env.SEED_EXPORT_FIXTURE_PATH) fs.writeFileSync(process.env.SEED_EXPORT_FIXTURE_PATH, JSON.stringify(validSeedPayload, null, 2), 'utf8');
}

if (typeof require !== "undefined" && require.main === module) {
  seedDatabase()
    .then(async () => {
      const pool = getPool();
      const totalLeads = await queryOne<{ cnt: number }>(
        pool,
        'SELECT COUNT(*) AS cnt FROM leads WHERE deleted_at IS NULL'
      );
      const totalUsers = await queryOne<{ cnt: number }>(
        pool,
        'SELECT COUNT(*) AS cnt FROM users'
      );
      console.log(
        `Seeded SalesDesk CRM MySQL database: ${totalUsers?.cnt} users across 3 teams, ${totalLeads?.cnt} active leads.`
      );
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Database seed failed:', err);
      await closePool();
      process.exit(1);
    });
}
