import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import {
  getPool,
  executeSql,
  queryOne,
  queryRows,
  withTransaction,
} from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import { enqueueOutboxEvent, writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, rateLimit } from '../../middleware/authMiddleware';
import {
  ActorContext,
  assertCanAssignOwner,
  buildActorContext,
  buildOwnerScopeSql,
  canAccessOwner,
} from '../../policies/scopePolicy';
import {
  MAX_IMPORT_ROWS,
  parseSpreadsheetBuffer,
} from '../../integrations/spreadsheetParser';
import {
  readPrivateStorageObject,
  writePrivateStorageObject,
} from '../../integrations/storageAdapter';
import {
  allocateOrUpdateIdentities,
  checkIdentityCollision,
  isValidBDPhone,
  isValidEmail,
  normalizeBDPhone,
  normalizeEmail,
  normalizeLeadSource,
  sanitizeCsvCell,
} from '../../utils/identity';
import { getDhakaPeriodRange, isValidDateKey, normalizeDecimalString } from '../../utils/datesAndMoney';
import {
  listCustomFieldDefinitions,
  syncCustomFieldValueRows,
  validateCustomFieldValues,
} from '../custom-fields/customFieldsService';

export const importsExportsRouter = Router();

const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

export function suggestColumnMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const h of headers) {
    const clean = h.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (['name', 'fullname', 'leadname', 'contactname', 'person'].includes(clean)) {
      mapping[h] = 'name';
    } else if (['company', 'companyname', 'organization', 'organisation', 'account'].includes(clean)) {
      mapping[h] = 'company';
    } else if (['phone', 'phonenumber', 'mobile', 'mobileno', 'cell', 'contactno'].includes(clean)) {
      mapping[h] = 'phone';
    } else if (['email', 'emailaddress', 'workemail', 'mail'].includes(clean)) {
      mapping[h] = 'email';
    } else if (['source', 'leadsource', 'channel'].includes(clean)) {
      mapping[h] = 'source';
    } else if (['status', 'leadstatus'].includes(clean)) {
      mapping[h] = 'status';
    } else if (['budget', 'estimatedbudget', 'value', 'dealvalue', 'amount'].includes(clean)) {
      mapping[h] = 'estimatedBudget';
    } else if (['designation', 'title', 'jobtitle', 'role'].includes(clean)) {
      mapping[h] = 'designation';
    } else if (['notes', 'note', 'remarks', 'comment', 'description'].includes(clean)) {
      mapping[h] = 'notes';
    } else if (['tags', 'tag'].includes(clean)) {
      mapping[h] = 'tags';
    }
  }
  return mapping;
}

function buildCsvBuffer(headers: string[], rows: Record<string, any>[]): Buffer {
  const headerLine = headers.map((h) => `"${sanitizeCsvCell(h).replace(/"/g, '""')}"`).join(',');
  const dataLines = rows.map((row) =>
    headers
      .map((h) => {
        const safe = sanitizeCsvCell(row[h] ?? '');
        return `"${safe.replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  return Buffer.from([headerLine, ...dataLines].join('\n'), 'utf8');
}

export async function formatImportJobDto(jobId: string) {
  const pool = getPool();
  const job = await queryOne<any>(pool, `SELECT * FROM import_jobs WHERE id = ? LIMIT 1`, [jobId]);
  if (!job) throw AppError.notFound('Import job not found.');

  const failedRows = await queryRows<any>(
    pool,
    `SELECT \`row_number\`, error_code, reason, raw_data_json
     FROM import_rows
     WHERE import_job_id = ? AND status = 'failed'
     ORDER BY \`row_number\` ASC
     LIMIT 250`,
    [jobId]
  );

  return {
    id: job.id,
    entityType: job.entity_type,
    fileName: job.file_name,
    startedAt:
      job.started_at instanceof Date ? job.started_at.toISOString() : String(job.started_at),
    completedAt: job.completed_at
      ? job.completed_at instanceof Date
        ? job.completed_at.toISOString()
        : String(job.completed_at)
      : undefined,
    status: job.status,
    policy: job.policy,
    totalRows: Number(job.total_rows),
    processedRows: Number(job.processed_rows),
    importedRows: Number(job.imported_rows),
    updatedRows: Number(job.updated_rows),
    skippedRows: Number(job.skipped_rows),
    failedRows: Number(job.failed_rows),
    failedCsvDownloadUrl:
      Number(job.failed_rows) > 0 ? `/api/v1/imports/${job.id}/failed-csv` : undefined,
    errors: failedRows.map((fr) => {
      const rawObj =
        typeof fr.raw_data_json === 'string'
          ? JSON.parse(fr.raw_data_json)
          : fr.raw_data_json;
      return {
        row: Number(fr.row_number),
        code: fr.error_code || 'ROW_VALIDATION_ERROR',
        reason: fr.reason || 'Validation failed',
        rawData: Object.values(rawObj || {}).join(','),
      };
    }),
  };
}

/**
 * Durable Background Import Processor (invoked by worker or in-process queue dispatcher).
 * Processes each row in its own bounded transaction so bad rows never roll back valid rows,
 * and retries are idempotent per (import_job_id, \`row_number\`).
 */
export async function processImportJob(jobId: string): Promise<void> {
  const pool = getPool();
  const job = await queryOne<any>(pool, `SELECT * FROM import_jobs WHERE id = ? LIMIT 1`, [jobId]);
  if (!job || job.status === 'completed') return;

  const initiatorUser = await queryOne<any>(
    pool,
    `SELECT u.*, t.name AS team_name
     FROM users u
     INNER JOIN teams t ON t.id = u.team_id
     WHERE u.id = ? LIMIT 1`,
    [job.initiator_id]
  );
  if (!initiatorUser || initiatorUser.status !== 'active') {
    await executeSql(
      pool,
      `UPDATE import_jobs SET status = 'failed', completed_at = NOW(3) WHERE id = ?`,
      [jobId]
    );
    return;
  }

  const initiatorCtx = await buildActorContext(
    pool,
    {
      id: initiatorUser.id,
      name: initiatorUser.name,
      email: initiatorUser.email,
      avatar: initiatorUser.avatar || '',
      role: initiatorUser.role,
      teamId: initiatorUser.team_id,
      teamName: initiatorUser.team_name,
      status: initiatorUser.status,
      version: Number(initiatorUser.version),
    },
    'import-worker',
    'csrf',
    `job-${jobId}`
  );

  await executeSql(
    pool,
    `UPDATE import_jobs SET status = 'processing' WHERE id = ?`,
    [jobId]
  );

  const fileBytes = await readPrivateStorageObject(job.storage_key);
  const parsed = parseSpreadsheetBuffer(job.file_name, fileBytes);
  const mapping: Record<string, string> = job.column_mapping_json
    ? typeof job.column_mapping_json === 'string'
      ? JSON.parse(job.column_mapping_json)
      : job.column_mapping_json
    : suggestColumnMapping(parsed.headers);

  const entityType: 'lead' | 'contact' = job.entity_type || 'lead';
  const policy: 'skip' | 'update' | 'create_anyway' = job.policy || 'skip';
  const defaultOwnerId = job.default_owner_id || initiatorUser.id;
  const cfDefs = await listCustomFieldDefinitions(pool, entityType);

  // Check which rows were already processed on an earlier attempt
  const existingRowNums = new Set<number>(
    (
      await queryRows<{ row_number: number }>(
        pool,
        `SELECT \`row_number\` FROM import_rows WHERE import_job_id = ?`,
        [jobId]
      )
    ).map((r) => Number(r.row_number))
  );

  for (let idx = 0; idx < parsed.rows.length; idx++) {
    const rowNumber = idx + 2; // 1-based with row 1 = header
    if (existingRowNums.has(rowNumber)) continue;

    const rawRow = parsed.rows[idx];
    const mapped: Record<string, any> = { customFields: {} };

    for (const [colHeader, targetField] of Object.entries(mapping)) {
      if (!targetField || targetField === 'ignore') continue;
      const val = rawRow[colHeader] ?? '';
      if (targetField.startsWith('customFields.')) {
        const cfKey = targetField.slice('customFields.'.length);
        mapped.customFields[cfKey] = val;
      } else {
        mapped[targetField] = val;
      }
    }

    // Fallback direct header lookup if mapping omitted standard names
    const name = String(mapped.name ?? rawRow.name ?? rawRow.Name ?? rawRow.Full_Name ?? '').trim();
    const company = String(
      mapped.company ?? rawRow.company ?? rawRow.Company ?? rawRow.Organization ?? ''
    ).trim();
    const rawPhone = String(
      mapped.phone ?? rawRow.phone ?? rawRow.Phone ?? rawRow.Mobile_No ?? ''
    ).trim();
    const rawEmail = String(
      mapped.email ?? rawRow.email ?? rawRow.Email ?? rawRow.Email_Address ?? ''
    ).trim();
    const rawSource = String(mapped.source ?? rawRow.source ?? rawRow.Source ?? 'Website').trim();
    const rawBudget = mapped.estimatedBudget ?? rawRow.budget ?? rawRow.Budget ?? '0';
    const designation = String(mapped.designation ?? rawRow.designation ?? '').trim() || null;
    const notes = String(mapped.notes ?? rawRow.notes ?? '').trim() || null;

    await withTransaction(async (conn) => {
      const recordOutcome = async (
        status: 'imported' | 'updated' | 'skipped' | 'failed',
        errorCode: string | null,
        reason: string | null,
        entityId: string | null
      ) => {
        await executeSql(
          conn,
          `INSERT IGNORE INTO import_rows
            (id, import_job_id, \`row_number\`, status, error_code, reason, entity_id, raw_data_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `irow-${crypto.randomUUID()}`,
            jobId,
            rowNumber,
            status,
            errorCode,
            reason,
            entityId,
            JSON.stringify(rawRow),
          ]
        );
      };

      // Validate mandatory fields
      if (!name) {
        await recordOutcome('failed', 'MISSING_NAME', 'Missing required Name', null);
        return;
      }
      if (entityType === 'lead' && !company) {
        await recordOutcome('failed', 'MISSING_COMPANY', 'Missing required Company name', null);
        return;
      }
      if (entityType === 'lead' && !isValidBDPhone(rawPhone)) {
        await recordOutcome(
          'failed',
          'INVALID_PHONE',
          'Invalid Bangladesh phone number (+880 check failed)',
          null
        );
        return;
      }
      if (entityType === 'contact' && !rawPhone && !rawEmail) {
        await recordOutcome(
          'failed',
          'MISSING_IDENTITY',
          'Contact requires at least a valid phone number or email',
          null
        );
        return;
      }
      if (rawPhone && !isValidBDPhone(rawPhone)) {
        await recordOutcome('failed', 'INVALID_PHONE', 'Invalid Bangladesh phone format', null);
        return;
      }
      if (rawEmail && !isValidEmail(rawEmail)) {
        await recordOutcome('failed', 'INVALID_EMAIL', 'Invalid email address format', null);
        return;
      }

      const source = normalizeLeadSource(rawSource) || 'Other';
      let budgetDec = '0.00';
      if (rawBudget !== undefined && rawBudget !== null && String(rawBudget).trim() !== '') {
        try {
          budgetDec = normalizeDecimalString(rawBudget);
          if (budgetDec.startsWith('-')) {
            await recordOutcome('failed', 'INVALID_BUDGET', 'Budget cannot be negative', null);
            return;
          }
        } catch {
          await recordOutcome('failed', 'INVALID_BUDGET', 'Invalid numeric budget amount', null);
          return;
        }
      }

      const cfVal = validateCustomFieldValues(cfDefs, entityType, mapped.customFields, false);
      if (Object.keys(cfVal.fieldErrors).length > 0) {
        await recordOutcome(
          'failed',
          'CUSTOM_FIELD_INVALID',
          Object.values(cfVal.fieldErrors)[0],
          null
        );
        return;
      }

      const normPhone = rawPhone ? normalizeBDPhone(rawPhone) : null;
      const normEmail = normalizeEmail(rawEmail);

      // Check duplicate collision in identity_registry with row lock
      let collision;
      try {
        collision = await checkIdentityCollision(conn, {
          phone: normPhone,
          email: normEmail,
          actor: initiatorCtx,
          forUpdate: true,
        });
      } catch (err: any) {
        if (err instanceof AppError && err.code === 'AMBIGUOUS_IDENTITY') {
          await recordOutcome('failed', 'AMBIGUOUS_IDENTITY', err.message, null);
          return;
        }
        throw err;
      }

      if (collision) {
        if (policy === 'skip') {
          await recordOutcome(
            'skipped',
            'DUPLICATE_SKIPPED',
            `Skipped duplicate ${collision.matchedField} (${collision.matchedValue})`,
            null
          );
          return;
        }

        if (policy === 'create_anyway') {
          // Section 6A: Strict uniqueness is enforced; duplicate rows under create_anyway return explicit DUPLICATE_POLICY_CONFLICT
          await recordOutcome(
            'failed',
            'DUPLICATE_POLICY_CONFLICT',
            `DUPLICATE_POLICY_CONFLICT: ${collision.matchedField} (${collision.matchedValue}) already exists; strict global identity uniqueness prevents duplicate creation.`,
            null
          );
          return;
        }

        if (policy === 'update') {
          // Check if the matched record is within initiator's permission scope!
          if (collision.redacted || collision.id === 'REDACTED') {
            await recordOutcome(
              'failed',
              'FORBIDDEN_DUPLICATE_UPDATE',
              'Cannot update existing duplicate record outside your permission scope.',
              null
            );
            return;
          }

          if (collision.entityType === 'Lead') {
            await executeSql(
              conn,
              `UPDATE leads
               SET name = ?, company = COALESCE(NULLIF(?, ''), company),
                   designation = COALESCE(?, designation),
                   estimated_budget = CASE WHEN ? != '0.00' THEN ? ELSE estimated_budget END,
                   notes = COALESCE(?, notes),
                   updated_by_id = ?, version = version + 1
               WHERE id = ? AND deleted_at IS NULL`,
              [
                name,
                company,
                designation,
                budgetDec,
                budgetDec,
                notes,
                initiatorUser.id,
                collision.id,
              ]
            );
            const beforeFields = await queryOne<any>(conn, 'SELECT custom_fields_json FROM leads WHERE id = ?', [collision.id]);
            const mergedFields = {...(typeof beforeFields.custom_fields_json === 'string' ? JSON.parse(beforeFields.custom_fields_json) : beforeFields.custom_fields_json || {}),...cfVal.normalized};
            await executeSql(conn, 'UPDATE leads SET custom_fields_json = ? WHERE id = ?', [JSON.stringify(mergedFields),collision.id]);
            await syncCustomFieldValueRows(conn, 'lead', collision.id, cfDefs, mergedFields);
            await recordOutcome('updated', null, 'Updated existing lead', collision.id);
            return;
          } else {
            await executeSql(
              conn,
              `UPDATE contacts
               SET name = ?, company_name = COALESCE(NULLIF(?, ''), company_name),
                   designation = COALESCE(?, designation),
                   notes = COALESCE(?, notes),
                   updated_by_id = ?, version = version + 1
               WHERE id = ? AND deleted_at IS NULL`,
              [name, company, designation, notes, initiatorUser.id, collision.id]
            );
            const beforeFields = await queryOne<any>(conn, 'SELECT custom_fields_json FROM contacts WHERE id = ?', [collision.id]);
            const mergedFields = {...(typeof beforeFields.custom_fields_json === 'string' ? JSON.parse(beforeFields.custom_fields_json) : beforeFields.custom_fields_json || {}),...cfVal.normalized};
            await executeSql(conn, 'UPDATE contacts SET custom_fields_json = ? WHERE id = ?', [JSON.stringify(mergedFields),collision.id]);
            await syncCustomFieldValueRows(conn, 'contact', collision.id, cfDefs, mergedFields);
            await recordOutcome('updated', null, 'Updated existing contact', collision.id);
            return;
          }
        }
      }

      // No collision -> insert new Lead or Contact
      try {
        if (entityType === 'lead') {
          const leadId = `lead-${crypto.randomUUID()}`;
          const personId = await allocateOrUpdateIdentities(conn, {
            primaryName: name,
            phone: normPhone,
            email: normEmail,
            activeLeadId: leadId,
            actor: initiatorCtx,
          });

          await executeSql(
            conn,
            `INSERT INTO leads
              (id, canonical_person_id, name, company, designation, phone, email,
               source, status, lead_score, estimated_budget, owner_id, tags_json,
               notes, custom_fields_json, last_contacted_at, last_activity_at, version, created_by_id, updated_by_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New', 78, ?, ?, ?, ?, ?, NOW(3), NOW(3), 1, ?, ?)`,
            [
              leadId,
              personId,
              name,
              company,
              designation,
              normPhone!,
              normEmail,
              source,
              budgetDec,
              defaultOwnerId,
              JSON.stringify(['Imported Batch']),
              notes,
              JSON.stringify(cfVal.normalized),
              initiatorUser.id,
              initiatorUser.id,
            ]
          );
          await syncCustomFieldValueRows(conn, 'lead', leadId, cfDefs, cfVal.normalized);
          await recordOutcome('imported', null, null, leadId);
        } else {
          const contactId = `cnt-${crypto.randomUUID()}`;
          const personId = await allocateOrUpdateIdentities(conn, {
            primaryName: name,
            phone: normPhone,
            email: normEmail,
            activeContactId: contactId,
            actor: initiatorCtx,
          });

          await executeSql(
            conn,
            `INSERT INTO contacts
              (id, canonical_person_id, name, phone, email, company_name, designation,
               relationship_role, tags_json, owner_id, notes, custom_fields_json, version, created_by_id, updated_by_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Decision Maker', ?, ?, ?, ?, 1, ?, ?)`,
            [
              contactId,
              personId,
              name,
              normPhone || '',
              normEmail,
              company,
              designation,
              JSON.stringify(['Imported Batch']),
              defaultOwnerId,
              notes,
              JSON.stringify(cfVal.normalized),
              initiatorUser.id,
              initiatorUser.id,
            ]
          );
          await syncCustomFieldValueRows(conn, 'contact', contactId, cfDefs, cfVal.normalized);
          await recordOutcome('imported', null, null, contactId);
        }
      } catch (err: any) {
        if (err instanceof AppError && err.code === 'DUPLICATE_IDENTITY') {
          if (policy === 'skip') {
            await recordOutcome('skipped', 'DUPLICATE_SKIPPED', err.message, null);
          } else {
            await recordOutcome('failed', 'DUPLICATE_IDENTITY', err.message, null);
          }
          return;
        }
        throw err;
      }
    });
  }

  // Recompute mutually exclusive summary counts directly from import_rows
  const summaryRows = await queryRows<{ status: string; cnt: number }>(
    pool,
    `SELECT status, COUNT(*) AS cnt
     FROM import_rows
     WHERE import_job_id = ?
     GROUP BY status`,
    [jobId]
  );

  const counts: Record<string, number> = {
    imported: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
  };
  for (const sr of summaryRows) {
    counts[sr.status] = Number(sr.cnt);
  }
  const processedTotal = counts.imported + counts.updated + counts.skipped + counts.failed;

  let failedCsvStorageKey: string | null = null;
  if (counts.failed > 0) {
    const failedList = await queryRows<any>(
      pool,
      `SELECT \`row_number\`, error_code, reason, raw_data_json
       FROM import_rows
       WHERE import_job_id = ? AND status = 'failed'
       ORDER BY \`row_number\` ASC`,
      [jobId]
    );

    const csvHeaders = ['row_number', 'error_code', 'reason', ...parsed.headers];
    const csvRows = failedList.map((fr) => {
      const rawObj =
        typeof fr.raw_data_json === 'string'
          ? JSON.parse(fr.raw_data_json)
          : fr.raw_data_json;
      return {
        row_number: fr.row_number,
        error_code: fr.error_code || 'VALIDATION_ERROR',
        reason: fr.reason || 'Failed validation',
        ...(rawObj || {}),
      };
    });

    const csvBuf = buildCsvBuffer(csvHeaders, csvRows);
    failedCsvStorageKey = await writePrivateStorageObject(csvBuf, 'imp_err');
  }

  await executeSql(
    pool,
    `UPDATE import_jobs
     SET status = 'completed',
         total_rows = ?,
         processed_rows = ?,
         imported_rows = ?,
         updated_rows = ?,
         skipped_rows = ?,
         failed_rows = ?,
         failed_csv_storage_key = ?,
         completed_at = NOW(3)
     WHERE id = ?`,
    [
      parsed.rows.length,
      processedTotal,
      counts.imported,
      counts.updated,
      counts.skipped,
      counts.failed,
      failedCsvStorageKey,
      jobId,
    ]
  );
}

// ============================================================================
// IMPORT HTTP ROUTES
// ============================================================================

importsExportsRouter.post(
  '/imports/preview',
  requireAuth,
  importUpload.single('file'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      let fileBuffer: Buffer;
      let fileName: string;

      if (req.file) {
        fileBuffer = req.file.buffer;
        fileName = req.file.originalname;
      } else if ((typeof req.body?.contentBase64 === 'string' || typeof req.body?.fileContentBase64 === 'string') && typeof req.body?.fileName === 'string') {
        fileBuffer = Buffer.from(req.body.contentBase64 || req.body.fileContentBase64, 'base64');
        fileName = req.body.fileName;
      } else if (typeof req.body?.csvText === 'string' && typeof req.body?.fileName === 'string') {
        fileBuffer = Buffer.from(req.body.csvText, 'utf8');
        fileName = req.body.fileName;
      } else {
        throw AppError.badRequest('Upload a .csv, .xlsx, or .xls file to preview.');
      }

      const parsed = parseSpreadsheetBuffer(fileName, fileBuffer);
      const suggestedMapping = suggestColumnMapping(parsed.headers);
      const storageKey = await writePrivateStorageObject(fileBuffer, 'imp_src');
      const jobId = `job-${crypto.randomUUID()}`;

      await executeSql(
        getPool(),
        `INSERT INTO import_jobs
          (id, initiator_id, entity_type, file_name, storage_key, status, policy,
           column_mapping_json, default_owner_id, total_rows)
         VALUES (?, ?, ?, ?, ?, 'preview_ready', 'skip', ?, ?, ?)`,
        [
          jobId,
          actor.user.id,
          req.body?.entityType === 'contact' ? 'contact' : 'lead',
          fileName,
          storageKey,
          JSON.stringify(suggestedMapping),
          actor.user.id,
          parsed.rows.length,
        ]
      );

      return sendSuccess(res, {
        jobId,
        fileName,
        totalRows: parsed.rows.length,
        maxAllowedRows: MAX_IMPORT_ROWS,
        headers: parsed.headers,
        suggestedMapping,
        sampleRows: parsed.rows.slice(0, 5),
      });
    } catch (err) {
      next(err);
    }
  }
);

importsExportsRouter.post(
  '/imports',
  requireAuth,
  importUpload.single('file'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const policy = req.body?.policy;
      if (!['skip', 'update', 'create_anyway'].includes(policy)) {
        throw AppError.validation('Choose a valid duplicate policy (skip, update, create_anyway).', {
          policy: 'Invalid duplicate policy.',
        });
      }

      const entityType: 'lead' | 'contact' =
        req.body?.entityType === 'contact' ? 'contact' : 'lead';
      const defaultOwnerId =
        typeof req.body?.defaultOwnerId === 'string' && req.body.defaultOwnerId.trim()
          ? req.body.defaultOwnerId.trim()
          : actor.user.id;

      assertCanAssignOwner(actor, defaultOwnerId);

      const jobId = await withTransaction(async conn => {
      let jobId = typeof req.body?.jobId === 'string' ? req.body.jobId.trim() : '';

      if (jobId) {
        const existingJob = await queryOne<any>(
          conn,
          `SELECT * FROM import_jobs WHERE id = ? LIMIT 1 FOR UPDATE`,
          [jobId]
        );
        if (!existingJob || existingJob.initiator_id !== actor.user.id) {
          throw AppError.notFound('Import preview job not found.');
        }

        if (existingJob.status !== 'preview_ready') throw AppError.badRequest('This import has already been submitted.');
        const customMapping =
          req.body?.columnMapping && typeof req.body.columnMapping === 'object'
            ? JSON.stringify(req.body.columnMapping)
            : typeof req.body?.columnMapping === 'string'
            ? req.body.columnMapping
            : typeof existingJob.column_mapping_json === 'string' ? existingJob.column_mapping_json : JSON.stringify(existingJob.column_mapping_json);

        await executeSql(
          conn,
          `UPDATE import_jobs
           SET policy = ?, entity_type = ?, default_owner_id = ?, column_mapping_json = ?, status = 'queued'
           WHERE id = ?`,
          [policy, entityType, defaultOwnerId, customMapping, jobId]
        );
      } else {
        let fileBuffer: Buffer;
        let fileName: string;
        if (req.file) {
          fileBuffer = req.file.buffer;
          fileName = req.file.originalname;
        } else if ((typeof req.body?.contentBase64 === 'string' || typeof req.body?.fileContentBase64 === 'string') && typeof req.body?.fileName === 'string') {
          fileBuffer = Buffer.from(req.body.contentBase64 || req.body.fileContentBase64, 'base64');
          fileName = req.body.fileName;
        } else if (typeof req.body?.csvText === 'string' && typeof req.body?.fileName === 'string') {
          fileBuffer = Buffer.from(req.body.csvText, 'utf8');
          fileName = req.body.fileName;
        } else {
          throw AppError.badRequest('Provide an uploaded file or a previewed jobId.');
        }

        const parsed = parseSpreadsheetBuffer(fileName, fileBuffer);
        const mapping =
          req.body?.columnMapping && typeof req.body.columnMapping === 'object'
            ? req.body.columnMapping
            : typeof req.body?.columnMapping === 'string'
            ? JSON.parse(req.body.columnMapping)
            : suggestColumnMapping(parsed.headers);

        const storageKey = await writePrivateStorageObject(fileBuffer, 'imp_src');
        jobId = `job-${crypto.randomUUID()}`;

        await executeSql(
          conn,
          `INSERT INTO import_jobs
            (id, initiator_id, entity_type, file_name, storage_key, status, policy,
             column_mapping_json, default_owner_id, total_rows)
           VALUES (?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?)`,
          [
            jobId,
            actor.user.id,
            entityType,
            fileName,
            storageKey,
            policy,
            JSON.stringify(mapping),
            defaultOwnerId,
            parsed.rows.length,
          ]
        );
      }

      await enqueueOutboxEvent(conn, 'IMPORT_JOB_QUEUED', { jobId });

      return jobId;
      });

      const dto = await formatImportJobDto(jobId);
      return sendSuccess(res, dto, {}, 202);
    } catch (err) {
      next(err);
    }
  }
);

importsExportsRouter.get('/imports', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const whereSql = actor.user.role === 'admin' ? '1=1' : 'initiator_id = ?';
    const params = actor.user.role === 'admin' ? [] : [actor.user.id];

    const jobs = await queryRows<{ id: string }>(
      pool,
      `SELECT id FROM import_jobs WHERE ${whereSql} ORDER BY created_at DESC LIMIT 50`,
      params
    );

    const results = [];
    for (const j of jobs) {
      results.push(await formatImportJobDto(j.id));
    }
    return sendSuccess(res, results);
  } catch (err) {
    next(err);
  }
});

importsExportsRouter.get('/imports/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const job = await queryOne<any>(
      pool,
      `SELECT id, initiator_id FROM import_jobs WHERE id = ? LIMIT 1`,
      [String(req.params.id)]
    );
    if (!job) throw AppError.notFound('Import job not found.');
    if (actor.user.role !== 'admin' && job.initiator_id !== actor.user.id) {
      throw AppError.notFound('Import job not found.');
    }

    const dto = await formatImportJobDto(job.id);
    return sendSuccess(res, dto);
  } catch (err) {
    next(err);
  }
});

importsExportsRouter.get(['/imports/:id/failed-csv', '/imports/:id/errors.csv'], requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const job = await queryOne<any>(
      pool,
      `SELECT * FROM import_jobs WHERE id = ? LIMIT 1`,
      [String(req.params.id)]
    );
    if (!job) throw AppError.notFound('Import job not found.');
    if (actor.user.role !== 'admin' && job.initiator_id !== actor.user.id) {
      throw AppError.notFound('Import job not found.');
    }
    if (!job.failed_csv_storage_key) {
      throw AppError.notFound('No failed rows CSV exists for this import job.');
    }

    const bytes = await readPrivateStorageObject(job.failed_csv_storage_key);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="failed_rows_${encodeURIComponent(job.id)}.csv"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(bytes);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// PERMISSION-RESPECTING CSV EXPORTS (Full Filtered Dataset + Formula Protection)
// ============================================================================

export async function generateExportCsvBuffer(
  actor: ActorContext,
  exportType: string,
  filters: Record<string, any> = {}
): Promise<{ fileName: string; buffer: Buffer; rowCount: number }> {
  const pool = getPool();

  if (exportType === 'leads') {
    const scope = buildOwnerScopeSql(actor, 'l.owner_id');
    const whereClauses: string[] = ['l.deleted_at IS NULL', scope.sql];
    const params: any[] = [...scope.params];

    if (filters.status && filters.status !== 'All') {
      whereClauses.push('l.status = ?');
      params.push(filters.status);
    }
    if (filters.source && filters.source !== 'All') {
      whereClauses.push('l.source = ?');
      params.push(normalizeLeadSource(filters.source) || filters.source);
    }
    if (filters.owner && filters.owner !== 'All') {
      whereClauses.push('l.owner_id = ?');
      params.push(filters.owner);
    }
    if (filters.search && String(filters.search).trim()) {
      const q = `%${String(filters.search).trim()}%`;
      whereClauses.push('(l.name LIKE ? OR l.company LIKE ? OR l.email LIKE ? OR l.phone LIKE ?)');
      params.push(q, q, q, q);
    }

    if (filters.tag) {whereClauses.push('JSON_CONTAINS(l.tags_json, JSON_QUOTE(?))');params.push(filters.tag);}
    if (filters.includeConverted === false || filters.includeConverted === 'false') whereClauses.push('l.converted_at IS NULL');
    if (filters.datePreset && filters.datePreset !== 'any') {
      const range=getDhakaPeriodRange(filters.datePreset,new Date(),filters.dateFrom,filters.dateTo);
      whereClauses.push('l.created_at >= ? AND l.created_at < ?');params.push(range.startUtc,range.endExclusiveUtc);
    }
    const exportOrder = ({newest:'l.created_at DESC, l.id DESC',score:'l.lead_score DESC, l.created_at DESC',budget:'l.estimated_budget DESC, l.created_at DESC',name:'l.name ASC, l.id ASC'} as Record<string,string>)[filters.sort || 'newest'] || 'l.created_at DESC, l.id DESC';
    const rows = await queryRows<any>(
      pool,
      `SELECT l.id, l.name, l.designation, l.company, l.phone, l.email, l.source, l.status,
              l.lead_score, l.estimated_budget, u.name AS owner_name, l.created_at
       FROM leads l
       INNER JOIN users u ON u.id = l.owner_id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY ${exportOrder}`,
      params
    );

    const headers = [
      'ID',
      'Name',
      'Designation',
      'Company',
      'Phone',
      'Email',
      'Source',
      'Status',
      'Lead_Score',
      'Estimated_Budget_BDT',
      'Owner',
      'Created',
    ];
    const formatted = rows.map((r) => ({
      ID: r.id,
      Name: r.name,
      Designation: r.designation || '',
      Company: r.company,
      Phone: r.phone,
      Email: r.email || '',
      Source: r.source,
      Status: r.status,
      Lead_Score: r.lead_score,
      Estimated_Budget_BDT: normalizeDecimalString(r.estimated_budget),
      Owner: r.owner_name,
      Created: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));

    return {
      fileName: 'salesdesk_leads_export.csv',
      buffer: buildCsvBuffer(headers, formatted),
      rowCount: formatted.length,
    };
  }

  if (exportType === 'contacts') {
    const scope = buildOwnerScopeSql(actor, 'c.owner_id');
    const where = ['c.deleted_at IS NULL', 'c.merged_into_contact_id IS NULL', scope.sql];
    const params = [...scope.params];
    if (filters.companyId) {where.push('c.company_id = ?');params.push(filters.companyId);}
    if (filters.tag) {where.push('JSON_CONTAINS(c.tags_json, JSON_QUOTE(?))');params.push(filters.tag);}
    if (filters.search) {where.push('(c.name LIKE ? OR c.company_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)');params.push(...Array(4).fill(`%${String(filters.search).trim()}%`));}
    const rows = await queryRows<any>(
      pool,
      `SELECT c.id, c.name, c.designation, c.company_name, c.phone, c.email, u.name AS owner_name
       FROM contacts c
       INNER JOIN users u ON u.id = c.owner_id
       WHERE ${where.join(' AND ')}
       ORDER BY c.created_at DESC`,
      params
    );
    const headers = ['ID', 'Name', 'Designation', 'Company', 'Phone', 'Email', 'Owner'];
    const formatted = rows.map((r) => ({
      ID: r.id,
      Name: r.name,
      Designation: r.designation || '',
      Company: r.company_name,
      Phone: r.phone,
      Email: r.email || '',
      Owner: r.owner_name,
    }));
    return {
      fileName: 'salesdesk_contacts_export.csv',
      buffer: buildCsvBuffer(headers, formatted),
      rowCount: formatted.length,
    };
  }

  if (exportType === 'companies') {
    const scope = buildOwnerScopeSql(actor, 'comp.owner_id');
    const where = ['comp.deleted_at IS NULL', scope.sql];
    const params = [...scope.params];
    if (filters.search) {where.push('(comp.name LIKE ? OR comp.industry LIKE ? OR comp.address LIKE ?)');params.push(...Array(3).fill(`%${String(filters.search).trim()}%`));}
    const rows = await queryRows<any>(
      pool,
      `SELECT comp.id, comp.name, comp.industry, comp.phone, comp.email, comp.address, u.name AS owner_name
       FROM companies comp
       INNER JOIN users u ON u.id = comp.owner_id
       WHERE ${where.join(' AND ')}
       ORDER BY comp.created_at DESC`,
      params
    );
    const headers = ['ID', 'Company', 'Industry', 'Phone', 'Email', 'Address', 'Owner'];
    const formatted = rows.map((r) => ({
      ID: r.id,
      Company: r.name,
      Industry: r.industry,
      Phone: r.phone,
      Email: r.email,
      Address: r.address,
      Owner: r.owner_name,
    }));
    return {
      fileName: 'salesdesk_companies_export.csv',
      buffer: buildCsvBuffer(headers, formatted),
      rowCount: formatted.length,
    };
  }

  if (exportType === 'deals') {
    const scope = buildOwnerScopeSql(actor, 'd.owner_id');
    const whereClauses: string[] = ['d.deleted_at IS NULL', scope.sql];
    const params: any[] = [...scope.params];
    if (filters.pipelineId && filters.pipelineId !== 'All') {
      whereClauses.push('d.pipeline_id = ?');
      params.push(filters.pipelineId);
    }

    if (filters.owner && filters.owner !== 'All') {whereClauses.push('d.owner_id = ?');params.push(filters.owner);}
    if (filters.stageId && filters.stageId !== 'All') {whereClauses.push('d.stage_id = ?');params.push(filters.stageId);}
    if (filters.search) {whereClauses.push('(d.title LIKE ? OR d.company_name LIKE ? OR d.contact_name LIKE ?)');params.push(...Array(3).fill(`%${String(filters.search).trim()}%`));}
    if (filters.minVal) {whereClauses.push('d.value >= ?');params.push(normalizeDecimalString(filters.minVal));}
    if (filters.maxVal) {whereClauses.push('d.value <= ?');params.push(normalizeDecimalString(filters.maxVal));}
    if (filters.closeFrom && isValidDateKey(filters.closeFrom)) {whereClauses.push('d.expected_close >= ?');params.push(filters.closeFrom);}
    if (filters.closeTo && isValidDateKey(filters.closeTo)) {whereClauses.push('d.expected_close <= ?');params.push(filters.closeTo);}
    const rows = await queryRows<any>(
      pool,
      `SELECT d.id, d.title, d.company_name, d.contact_name, ps.name AS stage_name,
              d.value, d.probability, d.expected_close, u.name AS owner_name
       FROM deals d
       INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
       INNER JOIN users u ON u.id = d.owner_id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY d.created_at DESC`,
      params
    );
    const headers = [
      'ID',
      'Title',
      'Company',
      'Contact',
      'Stage',
      'Value_BDT',
      'Probability_Pct',
      'Expected_Close',
      'Owner',
    ];
    const formatted = rows.map((r) => ({
      ID: r.id,
      Title: r.title,
      Company: r.company_name,
      Contact: r.contact_name,
      Stage: r.stage_name,
      Value_BDT: normalizeDecimalString(r.value),
      Probability_Pct: r.probability,
      Expected_Close:
        r.expected_close instanceof Date
          ? r.expected_close.toISOString().slice(0, 10)
          : String(r.expected_close).slice(0, 10),
      Owner: r.owner_name,
    }));
    return {
      fileName: 'salesdesk_deals_export.csv',
      buffer: buildCsvBuffer(headers, formatted),
      rowCount: formatted.length,
    };
  }

  throw AppError.validation(`Unsupported exportType "${exportType}".`);
}

importsExportsRouter.post(
  '/exports',
  requireAuth,
  rateLimit({ bucket: 'csv_export', maxRequests: 30, windowMs: 60_000 }),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const exportType = typeof req.body?.exportType === 'string' ? req.body.exportType.trim() : 'leads';
      const filters = req.body?.filters && typeof req.body.filters === 'object' ? req.body.filters : {};

      const generated = await generateExportCsvBuffer(actor, exportType, filters);
      const storageKey = await writePrivateStorageObject(generated.buffer, 'exp');
      const jobId = `exp-${crypto.randomUUID()}`;
      const expiresAt = new Date(Date.now() + 2 * 3600 * 1000);

      await executeSql(
        getPool(),
        `INSERT INTO export_jobs
          (id, initiator_id, export_type, filters_json, status, storage_key, file_name, row_count, expires_at, completed_at)
         VALUES (?, ?, ?, ?, 'completed', ?, ?, ?, ?, NOW(3))`,
        [
          jobId,
          actor.user.id,
          exportType,
          JSON.stringify({
            filters,
            roleSnapshot: actor.user.role,
            teamIdSnapshot: actor.user.teamId,
          }),
          storageKey,
          generated.fileName,
          generated.rowCount,
          expiresAt,
        ]
      );

      return sendSuccess(
        res,
        {
          id: jobId,
          exportType,
          fileName: generated.fileName,
          rowCount: generated.rowCount,
          status: 'completed',
          downloadUrl: `/api/v1/exports/${jobId}/download`,
        },
        {},
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

importsExportsRouter.get('/exports/:id/download', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const job = await queryOne<any>(
      pool,
      `SELECT * FROM export_jobs WHERE id = ? LIMIT 1`,
      [String(req.params.id)]
    );
    if (!job) throw AppError.notFound('Export artifact not found.');

    // Protect from cross-user access
    if (job.initiator_id !== actor.user.id) {
      throw AppError.forbidden('You do not have permission to download this export.');
    }

    if (new Date(job.expires_at).getTime() <= Date.now()) {
      throw AppError.notFound('Export artifact has expired. Please generate a new export.');
    }

    // Re-generate dynamically using the caller's CURRENT live permission scope so narrowed permissions never leak stale rows!
    const storedMeta = job.filters_json
      ? typeof job.filters_json === 'string'
        ? JSON.parse(job.filters_json)
        : job.filters_json
      : {};
    // Record ownership and managed-team membership can change independently of role/team snapshots.
    const fresh = await generateExportCsvBuffer(actor, job.export_type, storedMeta.filters || {});
    const csvBytes = fresh.buffer;
    res.setHeader('Cache-Control', 'private, no-store');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(job.file_name)}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(csvBytes);
  } catch (err) {
    next(err);
  }
});
