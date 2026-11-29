import {updateExtendedFields} from './recordFields';
import crypto from 'node:crypto';
import { Router } from 'express';
import { getPool, executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendList, sendSuccess } from '../../core/errors';
import { writeAuditLog } from '../../core/auditOutbox';
import { requireAuth } from '../../middleware/authMiddleware';
import {
  assertCanAccessOwner,
  assertCanAssignOwner,
  buildOwnerScopeSql,
} from '../../policies/scopePolicy';
import {
  allocateOrUpdateIdentities,
  isValidBDPhone,
  isValidEmail,
  normalizeBDPhone,
  normalizeEmail,
} from '../../utils/identity';
import { decimalToPresentationNumber, normalizeDecimalString } from '../../utils/datesAndMoney';
import {
  listCustomFieldDefinitions,
  syncCustomFieldValueRows,
  validateCustomFieldValues,
} from '../custom-fields/customFieldsService';

export const contactsCompaniesRouter = Router();

export function mapContactRowToDto(row: any) {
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

  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    email: row.email || '',
    companyId: row.company_id || undefined,
    companyName: row.company_name || '',
    designation: row.designation || undefined,
    department: row.department || undefined,
    relationshipRole: row.relationship_role || 'Decision Maker',
    tags,
    ownerId: row.owner_id,
    ownerName: row.owner_name || 'Assigned Rep',
    created: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    lastContacted: row.last_contacted_at
      ? row.last_contacted_at instanceof Date
        ? row.last_contacted_at.toISOString()
        : String(row.last_contacted_at)
      : undefined,
    notes: row.notes || undefined,
    customFields,
    version: Number(row.version ?? 1),
  };
}

export function mapCompanyRowToDto(row: any) {
  const customFields = row.custom_fields_json
    ? typeof row.custom_fields_json === 'string'
      ? JSON.parse(row.custom_fields_json)
      : row.custom_fields_json
    : {};
  const openDealsDec = normalizeDecimalString(row.open_deals_value ?? '0.00');
  const revDec = row.annual_revenue_bdt !== null && row.annual_revenue_bdt !== undefined
    ? normalizeDecimalString(row.annual_revenue_bdt)
    : undefined;

  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    email: row.email || '',
    website: row.website || '',
    address: row.address || '',
    industry: row.industry || 'Enterprise',
    accountTier: row.account_tier || 'Enterprise',
    employeeCount: row.employee_count || undefined,
    annualRevenueBDT: revDec ? decimalToPresentationNumber(revDec) : undefined,
    annualRevenueBDTDecimal: revDec,
    ownerId: row.owner_id,
    ownerName: row.owner_name || 'Assigned Rep',
    contactsCount: Number(row.contacts_count ?? 0),
    dealsCount: Number(row.deals_count ?? 0),
    openDealsValue: decimalToPresentationNumber(openDealsDec),
    openDealsValueDecimal: openDealsDec,
    created: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    notes: row.notes || undefined,
    customFields,
    version: Number(row.version ?? 1),
  };
}

// ============================================================================
// CONTACTS ENDPOINTS
// ============================================================================

contactsCompaniesRouter.get('/contacts', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));
    const offset = (page - 1) * pageSize;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const companyId = typeof req.query.companyId === 'string' ? req.query.companyId.trim() : '';

    const whereClauses: string[] = ['c.deleted_at IS NULL', 'c.merged_into_contact_id IS NULL'];
    const params: any[] = [];

    const scope = buildOwnerScopeSql(actor, 'c.owner_id');
    whereClauses.push(scope.sql);
    params.push(...scope.params);

    if (companyId) {
      whereClauses.push('c.company_id = ?');
      params.push(companyId);
    }

    if (tag) {
      whereClauses.push('JSON_CONTAINS(c.tags_json, JSON_QUOTE(?))');
      params.push(tag);
    }

    if (search) {
      const likeTerm = `%${search}%`;
      whereClauses.push(
        '(c.name LIKE ? OR c.company_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereSql = whereClauses.join(' AND ');
    const countRow = await queryOne<{ total: number }>(
      pool,
      `SELECT COUNT(*) AS total FROM contacts c WHERE ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const rows = await queryRows<any>(
      pool,
      `SELECT c.*, u.name AS owner_name
       FROM contacts c
       INNER JOIN users u ON u.id = c.owner_id
       WHERE ${whereSql}
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return sendList(res, rows.map(mapContactRowToDto), { page, pageSize, total });
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.post('/contacts', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const companyId = typeof body.companyId === 'string' && body.companyId.trim() ? body.companyId.trim() : null;
    const ownerId =
      typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : actor.user.id;

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = 'Contact name is required.';
    if (!rawPhone && !rawEmail) {
      fieldErrors.phone = 'At least one valid phone number or email address is required.';
    }
    if (rawPhone && !isValidBDPhone(rawPhone)) {
      fieldErrors.phone = 'Enter a valid Bangladesh phone number (+880).';
    }
    if (rawEmail && !isValidEmail(rawEmail)) {
      fieldErrors.email = 'Enter a valid email address.';
    }

    assertCanAssignOwner(actor, ownerId);

    const created = await withTransaction(async (conn) => {
      const cfDefs = await listCustomFieldDefinitions(conn, 'contact');
      const cfVal = validateCustomFieldValues(cfDefs, 'contact', body.customFields, false);
      Object.assign(fieldErrors, cfVal.fieldErrors);

      const ownerRow = await queryOne<any>(
        conn,
        `SELECT id, name FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [ownerId]
      );
      if (!ownerRow) fieldErrors.ownerId = 'Choose an active owner.';

      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Please correct the highlighted contact fields.', fieldErrors);
      }

      let resolvedCompanyId = companyId;
      let resolvedCompanyName = companyName;
      if (resolvedCompanyId) {
        const comp = await queryOne<any>(
          conn,
          `SELECT id, name, owner_id FROM companies WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
          [resolvedCompanyId]
        );
        if (!comp) throw AppError.notFound('Linked company not found.');
        assertCanAccessOwner(actor, comp.owner_id, 'Linked company not found.');
        resolvedCompanyName = comp.name;
      }

      const normPhone = rawPhone ? normalizeBDPhone(rawPhone) : '';
      const normEmail = normalizeEmail(rawEmail);
      const contactId = `cnt-${crypto.randomUUID()}`;

      const personId = await allocateOrUpdateIdentities(conn, {
        primaryName: name,
        phone: normPhone || null,
        email: normEmail,
        activeContactId: contactId,
        actor,
      });

      const tags = Array.isArray(body.tags)
        ? body.tags.map((t: any) => String(t).trim()).filter(Boolean)
        : ['Decision Maker'];

      await executeSql(
        conn,
        `INSERT INTO contacts
          (id, canonical_person_id, name, phone, email, company_id, company_name,
           designation, department, relationship_role, tags_json, owner_id, notes,
           custom_fields_json, version, created_by_id, updated_by_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          contactId,
          personId,
          name,
          normPhone,
          normEmail,
          resolvedCompanyId,
          resolvedCompanyName,
          typeof body.designation === 'string' ? body.designation.trim() : null,
          typeof body.department === 'string' ? body.department.trim() : null,
          typeof body.relationshipRole === 'string' ? body.relationshipRole : 'Decision Maker',
          JSON.stringify(tags),
          ownerRow.id,
          typeof body.notes === 'string' ? body.notes.trim() : null,
          JSON.stringify(cfVal.normalized),
          actor.user.id,
          actor.user.id,
        ]
      );

      await syncCustomFieldValueRows(conn, 'contact', contactId, cfDefs, cfVal.normalized);

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Contact',
        entityId: contactId,
        entityTitle: `${name} (${resolvedCompanyName || 'Individual'})`,
        action: 'create',
        newValue: name,
        requestId: req.requestId,
      });

      const row = await queryOne<any>(
        conn,
        `SELECT c.*, u.name AS owner_name FROM contacts c INNER JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1`,
        [contactId]
      );
      return mapContactRowToDto(row);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.get('/contacts/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const row = await queryOne<any>(
      pool,
      `SELECT c.*, u.name AS owner_name
       FROM contacts c
       INNER JOIN users u ON u.id = c.owner_id
       WHERE c.id = ? AND c.deleted_at IS NULL
       LIMIT 1`,
      [String(req.params.id)]
    );
    if (!row) throw AppError.notFound('Contact not found.');
    assertCanAccessOwner(actor, row.owner_id, 'Contact not found.');

    return sendSuccess(res, mapContactRowToDto(row));
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.patch('/contacts/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const contactId = String(req.params.id);
    const body = req.body || {};

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM contacts WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [contactId]
      );
      if (!existing) throw AppError.notFound('Contact not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Contact not found.');

      if (body.version !== undefined && Number(body.version) !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
      const rawPhone = body.phone !== undefined ? String(body.phone).trim() : existing.phone;
      const rawEmail = body.email !== undefined ? String(body.email).trim() : existing.email || '';

      const fieldErrors: Record<string, string> = {};
      if (!nextName) fieldErrors.name = 'Contact name is required.';
      if (!rawPhone && !rawEmail) {
        fieldErrors.phone = 'At least one phone or email is required.';
      }
      if (rawPhone && !isValidBDPhone(rawPhone)) {
        fieldErrors.phone = 'Enter a valid Bangladesh phone number.';
      }
      if (rawEmail && !isValidEmail(rawEmail)) {
        fieldErrors.email = 'Enter a valid email address.';
      }
      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Invalid contact update.', fieldErrors);
      }

      const normPhone = rawPhone ? normalizeBDPhone(rawPhone) : '';
      const normEmail = normalizeEmail(rawEmail);

      if (normPhone !== existing.phone || normEmail !== existing.email) {
        await allocateOrUpdateIdentities(conn, {
          canonicalPersonId: existing.canonical_person_id,
          primaryName: nextName,
          phone: normPhone || null,
          email: normEmail,
          activeContactId: contactId,
          actor,
        });
      }

      const nextCompanyName =
        body.companyName !== undefined ? String(body.companyName).trim() : existing.company_name;
      const nextDesignation =
        body.designation !== undefined ? String(body.designation).trim() : existing.designation;
      const nextTags =
        body.tags !== undefined && Array.isArray(body.tags)
          ? JSON.stringify(body.tags)
          : typeof existing.tags_json === 'string'
          ? existing.tags_json
          : JSON.stringify(existing.tags_json || []);

      await executeSql(
        conn,
        `UPDATE contacts
         SET name = ?, phone = ?, email = ?, company_name = ?, designation = ?,
             tags_json = ?, updated_by_id = ?, version = version + 1
         WHERE id = ?`,
        [
          nextName,
          normPhone,
          normEmail,
          nextCompanyName,
          nextDesignation,
          nextTags,
          actor.user.id,
          contactId,
        ]
      );

      await updateExtendedFields(conn, actor, 'contact', contactId, existing, body);
      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Contact',
        entityId: contactId,
        entityTitle: nextName,
        action: 'update',
        oldValue: existing.name,
        newValue: nextName,
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT c.*, u.name AS owner_name FROM contacts c INNER JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1`,
        [contactId]
      );
      return mapContactRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Transactional Contact Merge with history, tags, deal reference preservation & authorization check.
 */
contactsCompaniesRouter.post('/contacts/merge', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const primaryId = typeof req.body?.primaryId === 'string' ? req.body.primaryId.trim() : '';
    const secondaryId = typeof req.body?.secondaryId === 'string' ? req.body.secondaryId.trim() : '';
    const survivingData = req.body?.survivingData || {};

    if (!primaryId || !secondaryId || primaryId === secondaryId) {
      throw AppError.validation('Select two distinct contacts to merge.');
    }

    const merged = await withTransaction(async (conn) => {
      // Lock both contacts in deterministic ID order
      const lockIds = [primaryId, secondaryId].sort();
      await queryRows(
        conn,
        `SELECT id FROM contacts WHERE id IN (?, ?) ORDER BY id FOR UPDATE`,
        lockIds
      );

      const primary = await queryOne<any>(
        conn,
        `SELECT * FROM contacts WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
        [primaryId]
      );
      const secondary = await queryOne<any>(
        conn,
        `SELECT * FROM contacts WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
        [secondaryId]
      );

      if (!primary || !secondary) {
        throw AppError.notFound('One or both contacts could not be found.');
      }

      // Authorize BOTH primary and secondary contacts so merge cannot pull hidden cross-team records
      assertCanAccessOwner(actor, primary.owner_id, 'Primary contact not found.');
      assertCanAccessOwner(actor, secondary.owner_id, 'Secondary contact not found.');

      if (
        req.body?.primaryVersion !== undefined &&
        Number(req.body.primaryVersion) !== Number(primary.version)
      ) {
        throw AppError.versionConflict(Number(primary.version));
      }
      if (
        req.body?.secondaryVersion !== undefined &&
        Number(req.body.secondaryVersion) !== Number(secondary.version)
      ) {
        throw AppError.versionConflict(Number(secondary.version));
      }

      const primaryTags: string[] = primary.tags_json
        ? typeof primary.tags_json === 'string'
          ? JSON.parse(primary.tags_json)
          : primary.tags_json
        : [];
      const secondaryTags: string[] = secondary.tags_json
        ? typeof secondary.tags_json === 'string'
          ? JSON.parse(secondary.tags_json)
          : secondary.tags_json
        : [];
      const combinedTags = Array.from(new Set([...primaryTags, ...secondaryTags]));

      const survivingName =
        typeof survivingData.name === 'string' && survivingData.name.trim()
          ? survivingData.name.trim()
          : primary.name;
      const survivingPhone =
        typeof survivingData.phone === 'string' && isValidBDPhone(survivingData.phone)
          ? normalizeBDPhone(survivingData.phone)
          : primary.phone;
      const survivingEmail =
        typeof survivingData.email === 'string' && isValidEmail(survivingData.email)
          ? normalizeEmail(survivingData.email)
          : primary.email || secondary.email;
      const survivingCompanyName =
        typeof survivingData.companyName === 'string' && survivingData.companyName.trim()
          ? survivingData.companyName.trim()
          : primary.company_name || secondary.company_name;
      const combinedNotes = [primary.notes, secondary.notes].filter(Boolean).join('\n---\n') || null;

      // Re-point secondary's identity_registry rows to primary's canonical_person_id and contact_id
      await executeSql(
        conn,
        `UPDATE identity_registry
         SET canonical_person_id = ?, active_contact_id = ?
         WHERE canonical_person_id = ? OR active_contact_id = ?`,
        [primary.canonical_person_id, primary.id, secondary.canonical_person_id, secondary.id]
      );

      await executeSql(
        conn,
        `UPDATE canonical_persons SET merged_into_person_id = ? WHERE id = ?`,
        [primary.canonical_person_id, secondary.canonical_person_id]
      );

      // Re-point deals, activities, tasks, meetings, and converted leads from secondary to primary
      await executeSql(
        conn,
        `UPDATE deals SET contact_id = ?, contact_name = ?, version = version + 1 WHERE contact_id = ?`,
        [primary.id, survivingName, secondary.id]
      );
      await executeSql(
        conn,
        `UPDATE activities
         SET contact_id = ?,
             entity_id = CASE WHEN entity_type = 'contact' AND entity_id = ? THEN ? ELSE entity_id END,
             entity_title = CASE WHEN entity_type = 'contact' AND entity_id = ? THEN ? ELSE entity_title END
         WHERE contact_id = ? OR (entity_type = 'contact' AND entity_id = ?)`,
        [primary.id, secondary.id, primary.id, secondary.id, survivingName, secondary.id, secondary.id]
      );
      await executeSql(
        conn,
        `UPDATE tasks
         SET contact_id = ?,
             entity_id = CASE WHEN entity_type = 'contact' AND entity_id = ? THEN ? ELSE entity_id END
         WHERE contact_id = ? OR (entity_type = 'contact' AND entity_id = ?)`,
        [primary.id, secondary.id, primary.id, secondary.id, secondary.id]
      );
      await executeSql(
        conn,
        `UPDATE leads SET converted_contact_id = ? WHERE converted_contact_id = ?`,
        [primary.id, secondary.id]
      );

      await executeSql(conn, `UPDATE meetings SET contact_id = ?, entity_id = CASE WHEN entity_type = 'contact' AND entity_id = ? THEN ? ELSE entity_id END, entity_title = CASE WHEN entity_type = 'contact' THEN ? ELSE entity_title END, version = version + 1 WHERE contact_id = ?`, [primary.id, secondary.id, primary.id, survivingName, secondary.id]);
      const primaryFields = typeof primary.custom_fields_json === 'string' ? JSON.parse(primary.custom_fields_json) : primary.custom_fields_json || {};
      const secondaryFields = typeof secondary.custom_fields_json === 'string' ? JSON.parse(secondary.custom_fields_json) : secondary.custom_fields_json || {};
      const combinedFields = {...secondaryFields,...primaryFields};
      await executeSql(conn, 'UPDATE contacts SET custom_fields_json = ? WHERE id = ?', [JSON.stringify(combinedFields),primary.id]);
      await syncCustomFieldValueRows(conn,'contact',primary.id,await listCustomFieldDefinitions(conn,'contact'),combinedFields);

      // Update surviving primary contact
      await executeSql(
        conn,
        `UPDATE contacts
         SET name = ?, phone = ?, email = ?, company_name = ?, tags_json = ?, notes = ?,
             updated_by_id = ?, version = version + 1
         WHERE id = ?`,
        [
          survivingName,
          survivingPhone,
          survivingEmail,
          survivingCompanyName,
          JSON.stringify(combinedTags),
          combinedNotes,
          actor.user.id,
          primary.id,
        ]
      );

      // Tombstone secondary contact
      await executeSql(
        conn,
        `UPDATE contacts
         SET merged_into_contact_id = ?, deleted_at = NOW(3), deleted_by_id = ?, version = version + 1
         WHERE id = ?`,
        [primary.id, actor.user.id, secondary.id]
      );

      await executeSql(
        conn,
        `INSERT INTO contact_merges
          (id, primary_contact_id, secondary_contact_id, actor_id, surviving_data_json, secondary_snapshot_json)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          `cmrg-${crypto.randomUUID()}`,
          primary.id,
          secondary.id,
          actor.user.id,
          JSON.stringify({ survivingName, survivingPhone, survivingEmail, combinedTags }),
          JSON.stringify(secondary),
        ]
      );

      // Log timeline event on primary contact
      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, contact_id, timestamp)
         VALUES (?, 'note', ?, ?, ?, ?, 'contact', ?, ?, ?, NOW(3))`,
        [
          `act-${crypto.randomUUID()}`,
          `Merged duplicate contact ${secondary.name}`,
          `Combined history, tags, identities, and linked deals from ${secondary.name} (${secondary.phone}) into ${survivingName}.`,
          actor.user.id,
          actor.user.name,
          primary.id,
          survivingName,
          primary.id,
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Contact',
        entityId: primary.id,
        entityTitle: survivingName,
        action: 'merge',
        fieldChanged: 'mergedContact',
        oldValue: `${secondary.name} (${secondary.id})`,
        newValue: `${survivingName} (${primary.id})`,
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT c.*, u.name AS owner_name FROM contacts c INNER JOIN users u ON u.id = c.owner_id WHERE c.id = ? LIMIT 1`,
        [primary.id]
      );
      return mapContactRowToDto(refreshed);
    });

    return sendSuccess(res, merged);
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.delete('/contacts/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const contactId = String(req.params.id);

    await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM contacts WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [contactId]
      );
      if (!existing) throw AppError.notFound('Contact not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Contact not found.');

      await executeSql(
        conn,
        `UPDATE contacts SET deleted_at = NOW(3), deleted_by_id = ?, version = version + 1 WHERE id = ?`,
        [actor.user.id, contactId]
      );

      await executeSql(
        conn,
        `UPDATE identity_registry
         SET active_contact_id = NULL, trashed_until = DATE_ADD(NOW(3), INTERVAL 30 DAY)
         WHERE active_contact_id = ?`,
        [contactId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Contact',
        entityId: contactId,
        entityTitle: `${existing.name} (${existing.company_name})`,
        action: 'delete',
        oldValue: 'active',
        newValue: 'soft_deleted',
        requestId: req.requestId,
      });
    });

    return sendSuccess(res, { id: contactId, deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// COMPANIES ENDPOINTS
// ============================================================================

contactsCompaniesRouter.get('/companies', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));
    const offset = (page - 1) * pageSize;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const whereClauses: string[] = ['comp.deleted_at IS NULL'];
    const params: any[] = [];

    const scope = buildOwnerScopeSql(actor, 'comp.owner_id');
    whereClauses.push(scope.sql);
    params.push(...scope.params);

    if (search) {
      const likeTerm = `%${search}%`;
      whereClauses.push(
        '(comp.name LIKE ? OR comp.industry LIKE ? OR comp.address LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm);
    }

    const whereSql = whereClauses.join(' AND ');
    const countRow = await queryOne<{ total: number }>(
      pool,
      `SELECT COUNT(*) AS total FROM companies comp WHERE ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    // Permission-scoped subqueries for contactsCount, dealsCount, and openDealsValue
    const cntScope = buildOwnerScopeSql(actor, 'c.owner_id');
    const dealScope = buildOwnerScopeSql(actor, 'd.owner_id');

    const rows = await queryRows<any>(
      pool,
      `SELECT
         comp.*,
         u.name AS owner_name,
         (SELECT COUNT(*) FROM contacts c WHERE c.company_id = comp.id AND c.deleted_at IS NULL AND ${cntScope.sql}) AS contacts_count,
         (SELECT COUNT(*) FROM deals d WHERE d.company_id = comp.id AND d.deleted_at IS NULL AND ${dealScope.sql}) AS deals_count,
         COALESCE((
           SELECT SUM(d.value)
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           WHERE d.company_id = comp.id AND d.deleted_at IS NULL AND ps.is_won = 0 AND ps.is_lost = 0 AND ${dealScope.sql}
         ), '0.00') AS open_deals_value
       FROM companies comp
       INNER JOIN users u ON u.id = comp.owner_id
       WHERE ${whereSql}
       ORDER BY comp.created_at DESC, comp.id DESC
       LIMIT ? OFFSET ?`,
      [
        ...cntScope.params,
        ...dealScope.params,
        ...dealScope.params,
        ...params,
        pageSize,
        offset,
      ]
    );

    return sendList(res, rows.map(mapCompanyRowToDto), { page, pageSize, total });
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.post('/companies', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const industry = typeof body.industry === 'string' && body.industry.trim() ? body.industry.trim() : 'Enterprise';
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const website = typeof body.website === 'string' ? body.website.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const ownerId =
      typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : actor.user.id;

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = 'Company name is required.';
    if (rawPhone && !isValidBDPhone(rawPhone)) {
      fieldErrors.phone = 'Enter a valid Bangladesh phone number.';
    }
    if (rawEmail && !isValidEmail(rawEmail)) {
      fieldErrors.email = 'Enter a valid corporate email.';
    }

    assertCanAssignOwner(actor, ownerId);

    const created = await withTransaction(async (conn) => {
      const cfDefs = await listCustomFieldDefinitions(conn, 'company');
      const cfVal = validateCustomFieldValues(cfDefs, 'company', body.customFields, false);
      Object.assign(fieldErrors, cfVal.fieldErrors);

      const ownerRow = await queryOne<any>(
        conn,
        `SELECT id, name FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [ownerId]
      );
      if (!ownerRow) fieldErrors.ownerId = 'Choose an active owner.';

      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Please correct the highlighted company fields.', fieldErrors);
      }

      const companyId = `comp-${crypto.randomUUID()}`;
      const normPhone = rawPhone ? normalizeBDPhone(rawPhone) : '';
      const accountTier = ['Enterprise', 'Mid-Market', 'SMB'].includes(body.accountTier)
        ? body.accountTier
        : 'Enterprise';
      const annualRevDec =
        body.annualRevenueBDT !== undefined && body.annualRevenueBDT !== null && body.annualRevenueBDT !== ''
          ? normalizeDecimalString(body.annualRevenueBDT)
          : null;

      await executeSql(
        conn,
        `INSERT INTO companies
          (id, name, phone, email, website, address, industry, account_tier, employee_count,
           annual_revenue_bdt, owner_id, notes, custom_fields_json, version, created_by_id, updated_by_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          companyId,
          name,
          normPhone,
          rawEmail,
          website,
          address,
          industry,
          accountTier,
          typeof body.employeeCount === 'string' ? body.employeeCount : '250+',
          annualRevDec,
          ownerRow.id,
          typeof body.notes === 'string' ? body.notes : null,
          JSON.stringify(cfVal.normalized),
          actor.user.id,
          actor.user.id,
        ]
      );

      await syncCustomFieldValueRows(conn, 'company', companyId, cfDefs, cfVal.normalized);

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Company',
        entityId: companyId,
        entityTitle: name,
        action: 'create',
        newValue: name,
        requestId: req.requestId,
      });

      const row = await queryOne<any>(
        conn,
        `SELECT comp.*, u.name AS owner_name, 0 AS contacts_count, 0 AS deals_count, '0.00' AS open_deals_value
         FROM companies comp
         INNER JOIN users u ON u.id = comp.owner_id
         WHERE comp.id = ? LIMIT 1`,
        [companyId]
      );
      return mapCompanyRowToDto(row);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.get('/companies/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const companyId = String(req.params.id);

    const cntScope = buildOwnerScopeSql(actor, 'c.owner_id');
    const dealScope = buildOwnerScopeSql(actor, 'd.owner_id');

    const row = await queryOne<any>(
      pool,
      `SELECT
         comp.*,
         u.name AS owner_name,
         (SELECT COUNT(*) FROM contacts c WHERE c.company_id = comp.id AND c.deleted_at IS NULL AND ${cntScope.sql}) AS contacts_count,
         (SELECT COUNT(*) FROM deals d WHERE d.company_id = comp.id AND d.deleted_at IS NULL AND ${dealScope.sql}) AS deals_count,
         COALESCE((
           SELECT SUM(d.value)
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           WHERE d.company_id = comp.id AND d.deleted_at IS NULL AND ps.is_won = 0 AND ps.is_lost = 0 AND ${dealScope.sql}
         ), '0.00') AS open_deals_value
       FROM companies comp
       INNER JOIN users u ON u.id = comp.owner_id
       WHERE comp.id = ? AND comp.deleted_at IS NULL
       LIMIT 1`,
      [...cntScope.params, ...dealScope.params, ...dealScope.params, companyId]
    );

    if (!row) throw AppError.notFound('Company not found.');
    assertCanAccessOwner(actor, row.owner_id, 'Company not found.');

    return sendSuccess(res, mapCompanyRowToDto(row));
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.patch('/companies/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const companyId = String(req.params.id);
    const body = req.body || {};

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM companies WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [companyId]
      );
      if (!existing) throw AppError.notFound('Company not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Company not found.');

      if (body.version !== undefined && Number(body.version) !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
      if (!nextName) throw AppError.validation('Company name is required.', {name:'Enter a company name.'});
      const nextIndustry =
        body.industry !== undefined ? String(body.industry).trim() : existing.industry;
      const nextWebsite =
        body.website !== undefined ? String(body.website).trim() : existing.website;
      const nextAddress =
        body.address !== undefined ? String(body.address).trim() : existing.address;

      await executeSql(
        conn,
        `UPDATE companies
         SET name = ?, industry = ?, website = ?, address = ?, updated_by_id = ?, version = version + 1
         WHERE id = ?`,
        [nextName, nextIndustry, nextWebsite, nextAddress, actor.user.id, companyId]
      );

      await updateExtendedFields(conn, actor, 'company', companyId, existing, body);
      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Company',
        entityId: companyId,
        entityTitle: nextName,
        action: 'update',
        oldValue: existing.name,
        newValue: nextName,
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        conn,
        `SELECT comp.*, u.name AS owner_name, 0 AS contacts_count, 0 AS deals_count, '0.00' AS open_deals_value
         FROM companies comp
         INNER JOIN users u ON u.id = comp.owner_id
         WHERE comp.id = ? LIMIT 1`,
        [companyId]
      );
      return mapCompanyRowToDto(refreshed);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

contactsCompaniesRouter.delete('/companies/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const companyId = String(req.params.id);
    const forceCascade = req.query.cascade === 'true' && actor.user.role === 'admin';

    await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM companies WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [companyId]
      );
      if (!existing) throw AppError.notFound('Company not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Company not found.');

      const deps = await queryOne<any>(
        conn,
        `SELECT
           (SELECT COUNT(*) FROM contacts WHERE company_id = ? AND deleted_at IS NULL) AS active_contacts,
           (SELECT COUNT(*) FROM deals WHERE company_id = ? AND deleted_at IS NULL) AS active_deals`,
        [companyId, companyId]
      );

      const activeContacts = Number(deps?.active_contacts || 0);
      const activeDeals = Number(deps?.active_deals || 0);

      if ((activeContacts > 0 || activeDeals > 0) && !forceCascade) {
        throw new AppError({
          statusCode: 409,
          code: 'DEPENDENCY_CONFLICT',
          message: `Cannot delete company "${existing.name}" while it has ${activeContacts} active contact(s) and ${activeDeals} active deal(s). Remove or reassign child records first.`,
          details: { activeContacts, activeDeals },
        });
      }

      await executeSql(
        conn,
        `UPDATE companies SET deleted_at = NOW(3), deleted_by_id = ?, version = version + 1 WHERE id = ?`,
        [actor.user.id, companyId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Company',
        entityId: companyId,
        entityTitle: existing.name,
        action: 'delete',
        oldValue: 'active',
        newValue: 'soft_deleted',
        requestId: req.requestId,
      });
    });

    return sendSuccess(res, { id: companyId, deleted: true });
  } catch (err) {
    next(err);
  }
});
