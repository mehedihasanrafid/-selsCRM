import crypto from 'node:crypto';
import { Router } from 'express';
import { PoolConnection } from 'mysql2/promise';
import { getPool, executeSql, queryOne, queryRows, withTransaction, DbExecutor } from '../../core/database';
import { AppError, sendList, sendSuccess } from '../../core/errors';
import {
  checkIdempotency,
  enqueueOutboxEvent,
  saveIdempotency,
  writeAuditLog,
} from '../../core/auditOutbox';
import { requireAuth } from '../../middleware/authMiddleware';
import {
  ActorContext,
  assertCanAccessOwner,
  assertCanAssignOwner,
  assertRole,
  buildOwnerScopeSql,
} from '../../policies/scopePolicy';
import {
  allocateOrUpdateIdentities,
  checkIdentityCollision,
  isValidBDPhone,
  isValidEmail,
  normalizeBDPhone,
  normalizeEmail,
  normalizeLeadSource,
} from '../../utils/identity';
import {
  decimalToPresentationNumber,
  getDhakaPeriodRange,
  normalizeDecimalString,
  PeriodPreset,
} from '../../utils/datesAndMoney';
import {
  listCustomFieldDefinitions,
  syncCustomFieldValueRows,
  validateCustomFieldValues,
} from '../custom-fields/customFieldsService';

export const leadsRouter = Router();

export const ALLOWED_LOSS_OR_UNQUALIFY_REASONS = [
  'Price',
  'Competitor',
  'No Budget',
  'No Response',
  'Other',
] as const;

export function mapLeadRowToDto(row: any) {
  const tags = row.tags_json
    ? typeof row.tags_json === 'string'
      ? JSON.parse(row.tags_json)
      : row.tags_json
    : [];
  const customFields = row.custom_fields_json
    ? typeof row.custom_fields_json === 'string'
      ? JSON.parse(row.custom_fields_json)
      : row.custom_fields_json
    : {};
  const budgetDec = normalizeDecimalString(row.estimated_budget ?? '0.00');

  return {
    id: row.id,
    name: row.name,
    company: row.company,
    designation: row.designation || undefined,
    phone: row.phone,
    email: row.email || '',
    source: row.source,
    status: row.status,
    leadScore: Number(row.lead_score ?? 75),
    estimatedBudget: decimalToPresentationNumber(budgetDec),
    estimatedBudgetDecimal: budgetDec,
    ownerId: row.owner_id,
    ownerName: row.owner_name || 'Assigned Rep',
    created: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    lastContacted: row.last_contacted_at
      ? row.last_contacted_at instanceof Date
        ? row.last_contacted_at.toISOString()
        : String(row.last_contacted_at)
      : undefined,
    unqualifiedReason: row.unqualified_reason || undefined,
    tags,
    notes: row.notes || undefined,
    customFields,
    convertedAt: row.converted_at
      ? row.converted_at instanceof Date
        ? row.converted_at.toISOString()
        : String(row.converted_at)
      : undefined,
    convertedContactId: row.converted_contact_id || undefined,
    convertedCompanyId: row.converted_company_id || undefined,
    convertedDealId: row.converted_deal_id || undefined,
    version: Number(row.version ?? 1),
  };
}

export async function createLeadInTx(
  conn: PoolConnection,
  actor: ActorContext,
  rawInput: Record<string, any>,
  requestId: string
) {
  const name = typeof rawInput.name === 'string' ? rawInput.name.trim() : '';
  const company = typeof rawInput.company === 'string' ? rawInput.company.trim() : '';
  const designation = typeof rawInput.designation === 'string' ? rawInput.designation.trim() : null;
  const rawPhone = typeof rawInput.phone === 'string' ? rawInput.phone.trim() : '';
  const rawEmail = typeof rawInput.email === 'string' ? rawInput.email.trim() : '';
  const source = normalizeLeadSource(rawInput.source);
  const status = rawInput.status && ['New', 'Contacted', 'Qualified', 'Unqualified'].includes(rawInput.status)
    ? rawInput.status
    : 'New';
  const unqualifiedReason = rawInput.unqualifiedReason;
  const ownerId = typeof rawInput.ownerId === 'string' && rawInput.ownerId.trim()
    ? rawInput.ownerId.trim()
    : actor.user.id;

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = 'Enter the lead’s name.';
  if (!company) fieldErrors.company = 'Enter a company name.';
  if (!isValidBDPhone(rawPhone)) {
    fieldErrors.phone = 'Enter a valid Bangladesh phone number, e.g. 01712345678.';
  }
  if (rawEmail && !isValidEmail(rawEmail)) {
    fieldErrors.email = 'Enter a valid email address.';
  }
  if (!source) {
    fieldErrors.source = 'Choose a valid lead source.';
  }
  if (status === 'Unqualified' && !ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(unqualifiedReason)) {
    fieldErrors.unqualifiedReason = 'Choose a valid unqualification reason.';
  }

  let budgetDec = '0.00';
  if (rawInput.estimatedBudget !== undefined && rawInput.estimatedBudget !== null && rawInput.estimatedBudget !== '') {
    try {
      budgetDec = normalizeDecimalString(rawInput.estimatedBudget);
      if (budgetDec.startsWith('-')) {
        fieldErrors.estimatedBudget = 'Budget must be zero or a positive number.';
      }
    } catch {
      fieldErrors.estimatedBudget = 'Budget must be zero or a positive number.';
    }
  }

  const cfDefs = await listCustomFieldDefinitions(conn, 'lead');
  const cfValidation = validateCustomFieldValues(cfDefs, 'lead', rawInput.customFields, false);
  Object.assign(fieldErrors, cfValidation.fieldErrors);

  // Validate active owner & caller assignment permission
  assertCanAssignOwner(actor, ownerId);
  const ownerRow = await queryOne<any>(
    conn,
    `SELECT id, name, status FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
    [ownerId]
  );
  if (!ownerRow) {
    fieldErrors.ownerId = 'Choose an active owner.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw AppError.validation('Please correct the highlighted lead fields.', fieldErrors);
  }

  const normPhone = normalizeBDPhone(rawPhone);
  const normEmail = normalizeEmail(rawEmail);
  const leadId = `lead-${crypto.randomUUID()}`;

  const personId = await allocateOrUpdateIdentities(conn, {
    primaryName: name,
    phone: normPhone,
    email: normEmail,
    activeLeadId: leadId,
    actor,
  });

  const leadScore =
    rawInput.leadScore !== undefined && Number.isFinite(Number(rawInput.leadScore))
      ? Math.max(0, Math.min(100, Math.round(Number(rawInput.leadScore))))
      : 75;
  const tags = Array.isArray(rawInput.tags)
    ? rawInput.tags.map((t: any) => String(t).trim()).filter(Boolean)
    : ['New Inquiry'];
  const notes = typeof rawInput.notes === 'string' ? rawInput.notes.trim() : null;

  await executeSql(
    conn,
    `INSERT INTO leads
      (id, canonical_person_id, name, company, designation, phone, email, source, status,
       lead_score, estimated_budget, unqualified_reason, owner_id, tags_json, notes,
       custom_fields_json, last_contacted_at, last_activity_at, version, created_by_id, updated_by_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3), NOW(3), 1, ?, ?)`,
    [
      leadId,
      personId,
      name,
      company,
      designation,
      normPhone,
      normEmail,
      source,
      status,
      leadScore,
      budgetDec,
      status === 'Unqualified' ? unqualifiedReason : null,
      ownerRow.id,
      JSON.stringify(tags),
      notes,
      JSON.stringify(cfValidation.normalized),
      actor.user.id,
      actor.user.id,
    ]
  );

  await syncCustomFieldValueRows(conn, 'lead', leadId, cfDefs, cfValidation.normalized);

  // Create initial timeline activity
  await executeSql(
    conn,
    `INSERT INTO activities
      (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, timestamp)
     VALUES (?, 'lead_created', ?, ?, ?, ?, 'lead', ?, ?, ?, NOW(3))`,
    [
      `act-${crypto.randomUUID()}`,
      `Lead created from ${source}`,
      `Created by ${actor.user.name} and assigned to ${ownerRow.name}.`,
      actor.user.id,
      actor.user.name,
      leadId,
      name,
      leadId,
    ]
  );

  await writeAuditLog(conn, {
    actorId: actor.user.id,
    actorName: actor.user.name,
    entityType: 'Lead',
    entityId: leadId,
    entityTitle: `${name} (${company})`,
    action: 'create',
    newValue: `${name} (${normPhone})`,
    requestId,
  });

  if (ownerRow.id !== actor.user.id) {
    await enqueueOutboxEvent(conn, 'LEAD_ASSIGNED', {
      recipientId: ownerRow.id,
      actorId: actor.user.id,
      actorName: actor.user.name,
      leadId,
      leadName: name,
      company,
    });
  }

  const row = await queryOne<any>(
    conn,
    `SELECT l.*, u.name AS owner_name
     FROM leads l
     INNER JOIN users u ON u.id = l.owner_id
     WHERE l.id = ? LIMIT 1`,
    [leadId]
  );
  return mapLeadRowToDto(row);
}

leadsRouter.post('/leads/check-duplicate', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const phone = typeof req.body?.phone === 'string' ? req.body.phone : '';
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const excludeLeadId = typeof req.body?.excludeLeadId === 'string' ? req.body.excludeLeadId : undefined;
    const excludeContactId = typeof req.body?.excludeContactId === 'string' ? req.body.excludeContactId : undefined;

    const duplicate = await checkIdentityCollision(getPool(), {
      phone,
      email,
      excludeLeadId,
      excludeContactId,
      actor,
    });

    return sendSuccess(res, { duplicate });
  } catch (err: any) {
    if (err?.code === 'AMBIGUOUS_IDENTITY') {
      return sendSuccess(res, {
        duplicate: null,
        ambiguous: true,
        message: err.message,
        fieldErrors: err.fieldErrors,
      });
    }
    next(err);
  }
});

leadsRouter.get('/leads', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();

    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
    const offset = (page - 1) * pageSize;

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';
    const rawSource = typeof req.query.source === 'string' ? req.query.source.trim() : 'All';
    const owner = typeof req.query.owner === 'string' ? req.query.owner.trim() : 'All';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const includeConverted = req.query.includeConverted !== 'false';
    const datePreset = (typeof req.query.datePreset === 'string' ? req.query.datePreset : 'any') as
      | PeriodPreset
      | 'any';
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

    const whereClauses: string[] = ['l.deleted_at IS NULL'];
    const queryParams: any[] = [];

    if (!includeConverted) {
      whereClauses.push('l.converted_at IS NULL');
    }

    const scope = buildOwnerScopeSql(actor, 'l.owner_id');
    whereClauses.push(scope.sql);
    queryParams.push(...scope.params);

    if (status && status !== 'All') {
      whereClauses.push('l.status = ?');
      queryParams.push(status);
    }

    if (rawSource && rawSource !== 'All') {
      const mappedSource = normalizeLeadSource(rawSource);
      whereClauses.push('l.source = ?');
      queryParams.push(mappedSource || rawSource);
    }

    if (owner && owner !== 'All') {
      whereClauses.push('l.owner_id = ?');
      queryParams.push(owner);
    }

    if (tag) {
      whereClauses.push('JSON_CONTAINS(l.tags_json, JSON_QUOTE(?))');
      queryParams.push(tag);
    }

    if (datePreset && datePreset !== 'any') {
      try {
        const range = getDhakaPeriodRange(datePreset, new Date(), dateFrom, dateTo);
        whereClauses.push('l.created_at >= ? AND l.created_at < ?');
        queryParams.push(range.startUtc, range.endExclusiveUtc);
      } catch (err: any) {
        throw AppError.validation(err.message || 'Invalid date range filter.', {
          dateRange: err.message || 'Invalid date range.',
        });
      }
    }

    if (search) {
      const isPhoneLike = /^[+\d\s().-]+$/.test(search);
      const normPhone = isPhoneLike && isValidBDPhone(search) ? normalizeBDPhone(search) : null;
      const digitsOnly = isPhoneLike ? search.replace(/\D/g, '') : '';

      if (normPhone) {
        whereClauses.push('l.phone = ?');
        queryParams.push(normPhone);
      } else if (digitsOnly.length >= 4) {
        const likePhone = `%${digitsOnly}%`;
        whereClauses.push('l.phone LIKE ?');
        queryParams.push(likePhone);
      } else {
        const likeTerm = `%${search}%`;
        whereClauses.push('(l.name LIKE ? OR l.company LIKE ? OR l.email LIKE ? OR l.phone LIKE ?)');
        queryParams.push(likeTerm, likeTerm, likeTerm, likeTerm);
      }
    }

    // Custom field filters: query params prefixed with cf.<fieldKey> or cf_<fieldKey>
    for (const [qKey, qVal] of Object.entries(req.query)) {
      if ((qKey.startsWith('cf.') || qKey.startsWith('cf_')) && typeof qVal === 'string' && qVal.trim() !== '') {
        const fieldKey = qKey.slice(3);
        const trimmedVal = qVal.trim();
        whereClauses.push(`EXISTS (
          SELECT 1 FROM custom_field_values cfv
          INNER JOIN custom_field_definitions cfd ON cfd.id = cfv.definition_id
          WHERE cfv.entity_type = 'lead'
            AND cfv.entity_id = l.id
            AND cfd.field_key = ?
            AND (
              cfv.value_text = ?
              OR cfv.value_number = ?
              OR cfv.value_date = ?
              OR (cfv.value_boolean = 1 AND ? IN ('true', '1'))
              OR (cfv.value_boolean = 0 AND ? IN ('false', '0'))
            )
        )`);
        const numVal = Number.isFinite(Number(trimmedVal)) ? Number(trimmedVal) : null;
        queryParams.push(fieldKey, trimmedVal, numVal, trimmedVal, trimmedVal.toLowerCase(), trimmedVal.toLowerCase());
      }
    }

    let orderBySql = 'l.created_at DESC, l.id DESC';
    if (sort === 'name') orderBySql = 'l.name ASC, l.id ASC';
    else if (sort === 'score') orderBySql = 'l.lead_score DESC, l.id DESC';
    else if (sort === 'budget') orderBySql = 'l.estimated_budget DESC, l.id DESC';

    const whereSql = whereClauses.join(' AND ');

    const countRow = await queryOne<{ total: string | number }>(
      pool,
      `SELECT COUNT(*) AS total FROM leads l WHERE ${whereSql}`,
      queryParams
    );
    const total = Number(countRow?.total || 0);

    const rows = await queryRows<any>(
      pool,
      `SELECT l.*, u.name AS owner_name
       FROM leads l
       INNER JOIN users u ON u.id = l.owner_id
       WHERE ${whereSql}
       ORDER BY ${orderBySql}
       LIMIT ? OFFSET ?`,
      [...queryParams, pageSize, offset]
    );

    return sendList(res, rows.map(mapLeadRowToDto), { page, pageSize, total });
  } catch (err) {
    next(err);
  }
});

leadsRouter.post('/leads', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const created = await withTransaction((conn) =>
      createLeadInTx(conn, actor, req.body || {}, req.requestId)
    );
    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

leadsRouter.get('/leads/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const row = await queryOne<any>(
      pool,
      `SELECT l.*, u.name AS owner_name
       FROM leads l
       INNER JOIN users u ON u.id = l.owner_id
       WHERE l.id = ? AND l.deleted_at IS NULL
       LIMIT 1`,
      [String(req.params.id)]
    );
    if (!row) throw AppError.notFound('Lead not found.');
    assertCanAccessOwner(actor, row.owner_id, 'Lead not found.');

    return sendSuccess(res, mapLeadRowToDto(row));
  } catch (err) {
    next(err);
  }
});

leadsRouter.patch('/leads/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const leadId = String(req.params.id);
    const body = req.body || {};

    // Reject mass assignment of protected system/audit columns
    for (const forbiddenKey of ['id', 'created', 'createdAt', 'deletedAt', 'convertedAt', 'actorId']) {
      if (forbiddenKey in body) {
        delete body[forbiddenKey];
      }
    }

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name
         FROM leads l
         INNER JOIN users u ON u.id = l.owner_id
         WHERE l.id = ? AND l.deleted_at IS NULL
         FOR UPDATE`,
        [leadId]
      );
      if (!existing) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Lead not found.');

      const suppliedVersion =
        body.version !== undefined
          ? Number(body.version)
          : req.header('if-match')
          ? Number(req.header('if-match'))
          : undefined;

      if (suppliedVersion !== undefined && suppliedVersion !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      if (existing.converted_at && (body.phone !== undefined && normalizeBDPhone(body.phone) !== existing.phone || body.email !== undefined && normalizeEmail(body.email) !== existing.email)) {
        throw AppError.validation('Edit the converted contact to change this person’s phone or email.');
      }
      const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
      const nextCompany = body.company !== undefined ? String(body.company).trim() : existing.company;
      const nextDesignation =
        body.designation !== undefined ? String(body.designation).trim() : existing.designation;
      const rawPhone = body.phone !== undefined ? String(body.phone).trim() : existing.phone;
      const rawEmail = body.email !== undefined ? String(body.email).trim() : existing.email || '';
      const nextSource =
        body.source !== undefined ? normalizeLeadSource(body.source) : existing.source;
      const nextStatus = body.status !== undefined ? body.status : existing.status;
      const nextUnqualifiedReason =
        nextStatus === 'Unqualified'
          ? body.unqualifiedReason ?? existing.unqualified_reason
          : null;
      const nextOwnerId = body.ownerId !== undefined ? String(body.ownerId).trim() : existing.owner_id;

      const fieldErrors: Record<string, string> = {};
      if (!nextName) fieldErrors.name = 'Enter the lead’s name.';
      if (!nextCompany) fieldErrors.company = 'Enter a company name.';
      if (!isValidBDPhone(rawPhone)) {
        fieldErrors.phone = 'Enter a valid Bangladesh phone number.';
      }
      if (rawEmail && !isValidEmail(rawEmail)) {
        fieldErrors.email = 'Enter a valid email address.';
      }
      if (!nextSource) {
        fieldErrors.source = 'Choose a valid lead source.';
      }
      if (!['New', 'Contacted', 'Qualified', 'Unqualified'].includes(nextStatus)) {
        fieldErrors.status = 'Choose a valid lead status.';
      }
      if (
        nextStatus === 'Unqualified' &&
        !ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(nextUnqualifiedReason)
      ) {
        fieldErrors.unqualifiedReason = 'An unqualification reason is required.';
      }

      let nextBudgetDec = normalizeDecimalString(existing.estimated_budget);
      if (body.estimatedBudget !== undefined) {
        try {
          nextBudgetDec = normalizeDecimalString(body.estimatedBudget);
          if (nextBudgetDec.startsWith('-')) {
            fieldErrors.estimatedBudget = 'Budget must be zero or a positive number.';
          }
        } catch {
          fieldErrors.estimatedBudget = 'Budget must be zero or a positive number.';
        }
      }

      if (nextOwnerId !== existing.owner_id) {
        assertRole(actor, ['admin', 'manager'], 'Sales Executives cannot reassign leads.');
        assertCanAssignOwner(actor, nextOwnerId);
        const ownerCheck = await queryOne<any>(
          conn,
          `SELECT id FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
          [nextOwnerId]
        );
        if (!ownerCheck) fieldErrors.ownerId = 'Choose an active owner.';
      }

      const existingCf = existing.custom_fields_json
        ? typeof existing.custom_fields_json === 'string'
          ? JSON.parse(existing.custom_fields_json)
          : existing.custom_fields_json
        : {};
      const cfDefs = await listCustomFieldDefinitions(conn, 'lead');
      let mergedCf = existingCf;
      if (body.customFields !== undefined) {
        const cfVal = validateCustomFieldValues(
          cfDefs,
          'lead',
          { ...existingCf, ...(body.customFields || {}) },
          false
        );
        Object.assign(fieldErrors, cfVal.fieldErrors);
        mergedCf = { ...existingCf, ...cfVal.normalized };
      }

      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Please correct the highlighted fields.', fieldErrors);
      }

      const normPhone = normalizeBDPhone(rawPhone);
      const normEmail = normalizeEmail(rawEmail);
      const phoneChanged = normPhone !== normalizeBDPhone(existing.phone);
      const emailChanged = normEmail !== normalizeEmail(existing.email);

      if (phoneChanged || emailChanged) {
        await allocateOrUpdateIdentities(conn, {
          canonicalPersonId: existing.canonical_person_id,
          primaryName: nextName,
          phone: normPhone,
          email: normEmail,
          activeLeadId: existing.converted_at ? null : leadId,
          activeContactId: existing.converted_contact_id || null,
          actor,
        });
      }

      const nextTags =
        body.tags !== undefined && Array.isArray(body.tags)
          ? JSON.stringify(body.tags.map((t: any) => String(t).trim()).filter(Boolean))
          : typeof existing.tags_json === 'string'
          ? existing.tags_json
          : JSON.stringify(existing.tags_json || []);

      const nextNotes = body.notes !== undefined ? String(body.notes) : existing.notes;
      const nextScore =
        body.leadScore !== undefined
          ? Math.max(0, Math.min(100, Math.round(Number(body.leadScore))))
          : Number(existing.lead_score);

      const updateRes = await executeSql(
        conn,
        `UPDATE leads
         SET name = ?, company = ?, designation = ?, phone = ?, email = ?,
             source = ?, status = ?, lead_score = ?, estimated_budget = ?,
             unqualified_reason = ?, owner_id = ?, tags_json = ?, notes = ?,
             custom_fields_json = ?, updated_by_id = ?, version = version + 1
         WHERE id = ? AND version = ?`,
        [
          nextName,
          nextCompany,
          nextDesignation,
          normPhone,
          normEmail,
          nextSource,
          nextStatus,
          nextScore,
          nextBudgetDec,
          nextUnqualifiedReason,
          nextOwnerId,
          nextTags,
          nextNotes,
          JSON.stringify(mergedCf),
          actor.user.id,
          leadId,
          Number(existing.version),
        ]
      );

      if (updateRes.affectedRows === 0) {
        throw AppError.versionConflict(Number(existing.version));
      }

      if (body.customFields !== undefined) {
        await syncCustomFieldValueRows(conn, 'lead', leadId, cfDefs, mergedCf);
      }

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: leadId,
        entityTitle: `${nextName} (${nextCompany})`,
        action: nextOwnerId !== existing.owner_id ? 'reassign' : 'update',
        fieldChanged: nextStatus !== existing.status ? 'status' : 'details',
        oldValue: nextStatus !== existing.status ? existing.status : existing.name,
        newValue: nextStatus !== existing.status ? nextStatus : nextName,
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name
         FROM leads l
         INNER JOIN users u ON u.id = l.owner_id
         WHERE l.id = ? LIMIT 1`,
        [leadId]
      );
      return mapLeadRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Concurrency-Safe Lead Reassignment (POST /api/v1/leads/:id/reassign)
 */
leadsRouter.post('/leads/:id/reassign', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    assertRole(actor, ['admin', 'manager'], 'Only Administrators and Sales Managers can reassign leads.');

    const leadId = String(req.params.id);
    const newOwnerId = typeof req.body?.ownerId === 'string' ? req.body.ownerId.trim() : '';
    const suppliedVersion =
      req.body?.version !== undefined
        ? Number(req.body.version)
        : req.header('if-match')
        ? Number(req.header('if-match'))
        : undefined;

    if (!newOwnerId) {
      throw AppError.validation('Choose an active owner.', { ownerId: 'ownerId is required.' });
    }
    assertCanAssignOwner(actor, newOwnerId);

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name
         FROM leads l
         INNER JOIN users u ON u.id = l.owner_id
         WHERE l.id = ? AND l.deleted_at IS NULL
         FOR UPDATE`,
        [leadId]
      );
      if (!existing) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Lead not found.');

      if (!Number.isInteger(suppliedVersion) || suppliedVersion !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      const newOwner = await queryOne<any>(
        conn,
        `SELECT id, name, status FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [newOwnerId]
      );
      if (!newOwner) {
        throw AppError.validation('Selected owner is not an active user.', {
          ownerId: 'Choose an active owner.',
        });
      }

      const resUpdate = await executeSql(
        conn,
        `UPDATE leads
         SET owner_id = ?, updated_by_id = ?, version = version + 1
         WHERE id = ? AND version = ?`,
        [newOwner.id, actor.user.id, leadId, Number(existing.version)]
      );
      if (resUpdate.affectedRows === 0) {
        throw AppError.versionConflict(Number(existing.version));
      }

      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, timestamp)
         VALUES (?, 'stage_change', ?, ?, ?, ?, 'lead', ?, ?, ?, NOW(3))`,
        [
          `act-${crypto.randomUUID()}`,
          `Lead reassigned to ${newOwner.name}`,
          `Reassigned from ${existing.owner_name} to ${newOwner.name} by ${actor.user.name}.`,
          actor.user.id,
          actor.user.name,
          leadId,
          existing.name,
          leadId,
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: leadId,
        entityTitle: `${existing.name} (${existing.company})`,
        action: 'reassign',
        fieldChanged: 'owner',
        oldValue: existing.owner_name,
        newValue: newOwner.name,
        requestId: req.requestId,
      });

      if (newOwner.id !== actor.user.id) {
        await enqueueOutboxEvent(conn, 'LEAD_ASSIGNED', {
          recipientId: newOwner.id,
          actorId: actor.user.id,
          actorName: actor.user.name,
          leadId,
          leadName: existing.name,
          company: existing.company,
        });
      }

      const refreshed = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name
         FROM leads l
         INNER JOIN users u ON u.id = l.owner_id
         WHERE l.id = ? LIMIT 1`,
        [leadId]
      );
      return mapLeadRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

leadsRouter.post('/leads/:id/qualify', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const leadId = String(req.params.id);
    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name FROM leads l INNER JOIN users u ON u.id = l.owner_id WHERE l.id = ? AND l.deleted_at IS NULL FOR UPDATE`,
        [leadId]
      );
      if (!existing) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Lead not found.');

      if (req.body?.version !== undefined && Number(req.body.version) !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      await executeSql(
        conn,
        `UPDATE leads
         SET status = 'Qualified', unqualified_reason = NULL, lead_score = GREATEST(lead_score, 92),
             last_activity_at = NOW(3), updated_by_id = ?, version = version + 1
         WHERE id = ?`,
        [actor.user.id, leadId]
      );

      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, timestamp)
         VALUES (?, 'stage_change', 'Stage changed to Qualified', ?, ?, ?, 'lead', ?, ?, ?, NOW(3))`,
        [
          `act-${crypto.randomUUID()}`,
          `Lead qualified by ${actor.user.name}`,
          actor.user.id,
          actor.user.name,
          leadId,
          existing.name,
          leadId,
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: leadId,
        entityTitle: `${existing.name} (${existing.company})`,
        action: 'stage_change',
        fieldChanged: 'status',
        oldValue: existing.status,
        newValue: 'Qualified',
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name FROM leads l INNER JOIN users u ON u.id = l.owner_id WHERE l.id = ? LIMIT 1`,
        [leadId]
      );
      return mapLeadRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

leadsRouter.post('/leads/:id/unqualify', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const leadId = String(req.params.id);
    const reason = req.body?.reason;

    if (!ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(reason)) {
      throw AppError.validation('A valid unqualification reason is required.', {
        reason: 'Choose Price, Competitor, No Budget, No Response, or Other.',
      });
    }

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name FROM leads l INNER JOIN users u ON u.id = l.owner_id WHERE l.id = ? AND l.deleted_at IS NULL FOR UPDATE`,
        [leadId]
      );
      if (!existing) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Lead not found.');

      if (req.body?.version !== undefined && Number(req.body.version) !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      await executeSql(
        conn,
        `UPDATE leads
         SET status = 'Unqualified', unqualified_reason = ?, lead_score = 20,
             last_activity_at = NOW(3), updated_by_id = ?, version = version + 1
         WHERE id = ?`,
        [reason, actor.user.id, leadId]
      );

      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, timestamp)
         VALUES (?, 'stage_change', ?, ?, ?, ?, 'lead', ?, ?, ?, NOW(3))`,
        [
          `act-${crypto.randomUUID()}`,
          `Lead marked Unqualified (${reason})`,
          `Marked unqualified by ${actor.user.name} (${reason})`,
          actor.user.id,
          actor.user.name,
          leadId,
          existing.name,
          leadId,
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: leadId,
        entityTitle: `${existing.name} (${existing.company})`,
        action: 'stage_change',
        fieldChanged: 'status',
        oldValue: existing.status,
        newValue: `Unqualified (${reason})`,
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name FROM leads l INNER JOIN users u ON u.id = l.owner_id WHERE l.id = ? LIMIT 1`,
        [leadId]
      );
      return mapLeadRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Atomic Qualified Lead Conversion (POST /api/v1/leads/:id/convert)
 * Preserves history & canonical person identity without disabling duplicate checks.
 */
leadsRouter.post('/leads/:id/convert', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const leadId = String(req.params.id);
    const idempotencyKey =
      req.header('idempotency-key') ||
      (typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey : null);

    const createContact = req.body?.createContact !== false;
    const createCompany = req.body?.createCompany !== false;
    const createDeal = Boolean(req.body?.createDeal);
    const existingCompanyId =
      typeof req.body?.existingCompanyId === 'string' ? req.body.existingCompanyId.trim() : null;
    const existingContactId =
      typeof req.body?.existingContactId === 'string' ? req.body.existingContactId.trim() : null;

    if (!createContact && !existingContactId && !createCompany && !existingCompanyId) {
      throw AppError.validation(
        'Conversion requires creating or selecting at least a Contact or a Company.'
      );
    }

    const conversionResult = await withTransaction(async (conn) => {
      const idem = await checkIdempotency(conn, {
        actorId: actor.user.id,
        operation: `convert_lead:${leadId}`,
        idempotencyKey,
        requestPayload: req.body,
      });
      if (idem.hit) {
        return idem.body;
      }

      const lead = await queryOne<any>(
        conn,
        `SELECT l.*, u.name AS owner_name
         FROM leads l
         INNER JOIN users u ON u.id = l.owner_id
         WHERE l.id = ? AND l.deleted_at IS NULL
         FOR UPDATE`,
        [leadId]
      );
      if (!lead) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, lead.owner_id, 'Lead not found.');

      // Idempotent retry when lead was already converted
      if (lead.converted_at) {
        const existingOutcome = {
          leadId: lead.id,
          contactId: lead.converted_contact_id || undefined,
          companyId: lead.converted_company_id || undefined,
          dealId: lead.converted_deal_id || undefined,
          alreadyConverted: true,
        };
        return existingOutcome;
      }

      if (
        req.body?.version !== undefined &&
        Number(req.body.version) !== Number(lead.version)
      ) {
        throw AppError.versionConflict(Number(lead.version));
      }

      if (lead.status !== 'Qualified') {
        throw AppError.validation(
          'Only a Qualified lead can be converted into a Contact, Company, or Deal.',
          { status: 'Qualify the lead before converting.' }
        );
      }

      const leadTags: string[] = lead.tags_json
        ? typeof lead.tags_json === 'string'
          ? JSON.parse(lead.tags_json)
          : lead.tags_json
        : [];
      const leadCf = lead.custom_fields_json
        ? typeof lead.custom_fields_json === 'string'
          ? JSON.parse(lead.custom_fields_json)
          : lead.custom_fields_json
        : {};

      // 1. Resolve or create Company (only if requested; never auto-merge unrelated companies without authorization)
      let companyId: string | null = null;
      let companyName = lead.company;

      if (existingCompanyId) {
        const existingComp = await queryOne<any>(
          conn,
          `SELECT id, name, owner_id FROM companies WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
          [existingCompanyId]
        );
        if (!existingComp) throw AppError.notFound('Selected company not found.');
        assertCanAccessOwner(actor, existingComp.owner_id, 'Selected company not found.');
        companyId = existingComp.id;
        companyName = existingComp.name;
      } else if (createCompany) {
        companyId = `comp-${crypto.randomUUID()}`;
        const industry =
          typeof req.body?.companyIndustry === 'string' && req.body.companyIndustry.trim()
            ? req.body.companyIndustry.trim()
            : leadCf.industry_vertical || 'Enterprise';
        const website =
          typeof req.body?.companyWebsite === 'string' ? req.body.companyWebsite.trim() : '';
        const address =
          typeof req.body?.companyAddress === 'string' ? req.body.companyAddress.trim() : '';

        await executeSql(
          conn,
          `INSERT INTO companies
            (id, name, phone, email, website, address, industry, account_tier, owner_id, notes, version, created_by_id, updated_by_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Enterprise', ?, ?, 1, ?, ?)`,
          [
            companyId,
            lead.company,
            lead.phone,
            lead.email || '',
            website,
            address,
            industry,
            lead.owner_id,
            lead.notes,
            actor.user.id,
            actor.user.id,
          ]
        );
      }

      // 2. Resolve or create Contact and transition identity_registry
      let contactId: string | null = null;
      let contactName = lead.name;

      if (existingContactId) {
        const existingCnt = await queryOne<any>(
          conn,
          `SELECT id, name, owner_id, canonical_person_id FROM contacts WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
          [existingContactId]
        );
        if (!existingCnt) throw AppError.notFound('Selected contact not found.');
        assertCanAccessOwner(actor, existingCnt.owner_id, 'Selected contact not found.');
        contactId = existingCnt.id;
        contactName = existingCnt.name;

        await executeSql(
          conn,
          `UPDATE identity_registry
           SET active_lead_id = NULL, active_contact_id = ?
           WHERE canonical_person_id = ?`,
          [contactId, lead.canonical_person_id]
        );
      } else if (createContact) {
        contactId = `cnt-${crypto.randomUUID()}`;
        const contactTags = Array.from(new Set([...leadTags, 'Converted Lead']));

        // Transition canonical person's identities from active_lead_id -> active_contact_id
        await allocateOrUpdateIdentities(conn, {
          canonicalPersonId: lead.canonical_person_id,
          primaryName: lead.name,
          phone: lead.phone,
          email: lead.email,
          activeLeadId: null,
          activeContactId: contactId,
          actor,
        });

        await executeSql(
          conn,
          `INSERT INTO contacts
            (id, canonical_person_id, name, phone, email, company_id, company_name,
             designation, relationship_role, tags_json, owner_id, notes, last_contacted_at,
             version, created_by_id, updated_by_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Decision Maker', ?, ?, ?, NOW(3), 1, ?, ?)`,
          [
            contactId,
            lead.canonical_person_id,
            lead.name,
            lead.phone,
            lead.email,
            companyId,
            companyName,
            lead.designation || 'Decision Maker',
            JSON.stringify(contactTags),
            lead.owner_id,
            lead.notes,
            actor.user.id,
            actor.user.id,
          ]
        );
      } else {
        // Lead converted without contact creation: release active_lead_id while preserving canonical person
        await executeSql(
          conn,
          `UPDATE identity_registry SET active_lead_id = NULL WHERE canonical_person_id = ?`,
          [lead.canonical_person_id]
        );
      }

      // 3. Optional Deal creation
      let dealId: string | null = null;
      if (createDeal) {
        const requestedPipeId =
          typeof req.body?.pipelineId === 'string' && req.body.pipelineId.trim()
            ? req.body.pipelineId.trim()
            : null;
        const pipelineRow = requestedPipeId
          ? await queryOne<any>(
              conn,
              `SELECT id, name FROM pipelines WHERE id = ? AND is_archived = 0 LIMIT 1`,
              [requestedPipeId]
            )
          : await queryOne<any>(
              conn,
              `SELECT id, name FROM pipelines WHERE is_archived = 0 ORDER BY is_default DESC, created_at ASC LIMIT 1`
            );
        if (!pipelineRow) {
          throw AppError.validation('Target pipeline does not exist.', {
            pipelineId: 'Choose a valid pipeline.',
          });
        }

        const firstStage = await queryOne<any>(
          conn,
          `SELECT id, name, probability, is_won, is_lost
           FROM pipeline_stages
           WHERE pipeline_id = ? AND is_won = 0 AND is_lost = 0
           ORDER BY stage_order ASC
           LIMIT 1`,
          [pipelineRow.id]
        );
        if (!firstStage) {
          throw AppError.validation('Target pipeline has no open starting stage.');
        }

        const dealTitle =
          typeof req.body?.dealTitle === 'string' && req.body.dealTitle.trim()
            ? req.body.dealTitle.trim()
            : `${companyName} Opportunity`;

        let dealValDec = normalizeDecimalString(lead.estimated_budget ?? '0.00');
        if (req.body?.dealValue !== undefined && req.body?.dealValue !== null && req.body?.dealValue !== '') {
          try {
            dealValDec = normalizeDecimalString(req.body.dealValue);
            if (dealValDec.startsWith('-')) {
              throw AppError.validation('Deal value must be zero or positive.', {
                dealValue: 'Deal value cannot be negative.',
              });
            }
          } catch {
            throw AppError.validation('Enter a valid deal value in BDT.', {
              dealValue: 'Invalid deal value.',
            });
          }
        }

        const expectedClose =
          typeof req.body?.expectedClose === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.expectedClose)
            ? req.body.expectedClose
            : new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);

        dealId = `deal-${crypto.randomUUID()}`;
        await executeSql(
          conn,
          `INSERT INTO deals
            (id, title, pipeline_id, stage_id, company_id, company_name, contact_id, contact_name,
             value, probability, priority, health_status, expected_close, owner_id,
             origin_lead_id, origin_source, tags_json, notes, version, created_by_id, updated_by_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'high', 'on_track', ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          [
            dealId,
            dealTitle,
            pipelineRow.id,
            firstStage.id,
            companyId,
            companyName,
            contactId,
            contactName,
            dealValDec,
            Number(firstStage.probability ?? 25),
            expectedClose,
            lead.owner_id,
            lead.id,
            lead.source,
            JSON.stringify(leadTags),
            lead.notes,
            actor.user.id,
            actor.user.id,
          ]
        );

        await executeSql(
          conn,
          `INSERT INTO deal_stage_history
            (id, deal_id, from_stage_id, from_stage_name, to_stage_id, to_stage_name, changed_by_id, changed_by_name, reason)
           VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, 'Converted from qualified lead')`,
          [
            `dsh-${crypto.randomUUID()}`,
            dealId,
            firstStage.id,
            firstStage.name,
            actor.user.id,
            actor.user.name,
          ]
        );
      }

      for (const [entity, entityId, isNew] of [['company',companyId,createCompany&&!existingCompanyId],['contact',contactId,createContact&&!existingContactId],['deal',dealId,createDeal]] as const) {
        if (!entityId || !isNew) continue;
        const definitions = await listCustomFieldDefinitions(conn,entity);
        const checked = validateCustomFieldValues(definitions,entity,req.body?.[`${entity}CustomFields`] || {},false);
        if (Object.keys(checked.fieldErrors).length) throw AppError.validation(`Complete the ${entity} custom fields before conversion.`,checked.fieldErrors);
        const table = entity === 'company' ? 'companies' : `${entity}s`;
        await executeSql(conn,`UPDATE ${table} SET custom_fields_json = ? WHERE id = ?`,[JSON.stringify(checked.normalized),entityId]);
        await syncCustomFieldValueRows(conn,entity,entityId,definitions,checked.normalized);
        await writeAuditLog(conn,{actorId:actor.user.id,actorName:actor.user.name,entityType:entity,entityId,entityTitle:lead.name,action:'create',newValue:JSON.stringify({convertedFromLeadId:lead.id,customFields:checked.normalized}),requestId:req.requestId});
      }

      // 4. Mark lead converted & preserve lineage
      const updatedTags = Array.from(new Set([...leadTags, 'Converted']));
      await executeSql(
        conn,
        `UPDATE leads
         SET converted_at = NOW(3),
             converted_by_id = ?,
             converted_contact_id = ?,
             converted_company_id = ?,
             converted_deal_id = ?,
             tags_json = ?,
             updated_by_id = ?,
             version = version + 1
         WHERE id = ?`,
        [
          actor.user.id,
          contactId,
          companyId,
          dealId,
          JSON.stringify(updatedTags),
          actor.user.id,
          lead.id,
        ]
      );

      // Copy/link timeline event onto converted entities while keeping lead's original activities intact
      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, lead_id, contact_id, company_id, deal_id, timestamp)
         VALUES (?, 'stage_change', ?, ?, ?, ?, 'lead', ?, ?, ?, ?, ?, ?, NOW(3))`,
        [
          `act-${crypto.randomUUID()}`,
          `Lead converted into ${[contactId && 'Contact', companyId && 'Company', dealId && 'Deal'].filter(Boolean).join(', ')}`,
          `Converted by ${actor.user.name} preserving full qualification history.`,
          actor.user.id,
          actor.user.name,
          lead.id,
          lead.name,
          lead.id,
          contactId,
          companyId,
          dealId,
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: lead.id,
        entityTitle: `${lead.name} (${lead.company})`,
        action: 'convert',
        oldValue: 'Qualified (unconverted)',
        newValue: JSON.stringify({ contactId, companyId, dealId }),
        requestId: req.requestId,
      });

      const outcome = {
        leadId: lead.id,
        contactId: contactId || undefined,
        companyId: companyId || undefined,
        dealId: dealId || undefined,
      };

      await saveIdempotency(conn, {
        actorId: actor.user.id,
        operation: `convert_lead:${leadId}`,
        idempotencyKey,
        requestHash: idem.requestHash,
        responseStatus: 200,
        responseBody: outcome,
      });

      return outcome;
    });

    return sendSuccess(res, conversionResult);
  } catch (err) {
    next(err);
  }
});

leadsRouter.delete('/leads/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const leadId = String(req.params.id);

    await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM leads WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [leadId]
      );
      if (!existing) throw AppError.notFound('Lead not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Lead not found.');

      await executeSql(
        conn,
        `UPDATE leads
         SET deleted_at = NOW(3), deleted_by_id = ?, version = version + 1
         WHERE id = ?`,
        [actor.user.id, leadId]
      );

      // Reserve identity for 30 days in identity_registry if unconverted
      await executeSql(
        conn,
        `UPDATE identity_registry
         SET active_lead_id = NULL,
             trashed_until = DATE_ADD(NOW(3), INTERVAL 30 DAY)
         WHERE active_lead_id = ? AND active_contact_id IS NULL`,
        [leadId]
      );

      // Cancel pending task reminders for tasks attached to this soft-deleted lead
      await executeSql(
        conn,
        `UPDATE task_reminder_deliveries trd
         INNER JOIN tasks t ON t.id = trd.task_id
         SET trd.status = 'cancelled'
         WHERE t.lead_id = ? AND trd.status = 'pending'`,
        [leadId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Lead',
        entityId: leadId,
        entityTitle: `${existing.name} (${existing.company})`,
        action: 'delete',
        oldValue: 'active',
        newValue: 'soft_deleted (30-day restore window)',
        requestId: req.requestId,
      });
    });

    return sendSuccess(res, { id: leadId, deleted: true });
  } catch (err) {
    next(err);
  }
});
