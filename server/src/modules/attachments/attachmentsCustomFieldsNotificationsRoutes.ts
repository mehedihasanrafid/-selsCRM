import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { getPool, executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import { writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, requireRoles, rateLimit } from '../../middleware/authMiddleware';
import {
  deletePrivateStorageObject,
  MAX_ATTACHMENT_BYTES,
  readPrivateStorageObject,
  validateUploadedFile,
  writePrivateStorageObject,
} from '../../integrations/storageAdapter';
import {
  listCustomFieldDefinitions,
  CustomFieldEntityType,
  CustomFieldType,
} from '../custom-fields/customFieldsService';
import { resolveAndAuthorizeRelatedRecord } from '../activities/dailyWorkRoutes';
import { buildOwnerScopeSql, buildParentScopeSql } from '../../policies/scopePolicy';

export const attachmentsCustomFieldsNotificationsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_ATTACHMENT_BYTES + 1024, // Check exact limit inside validateUploadedFile to return clean 413
  },
});

// ============================================================================
// CUSTOM FIELDS DEFINITIONS (Admin CRUD + Public Authenticated List)
// ============================================================================

attachmentsCustomFieldsNotificationsRouter.get(
  '/custom-fields',
  requireAuth,
  async (req, res, next) => {
    try {
      const entityType =
        typeof req.query.entityType === 'string' &&
        ['lead', 'contact', 'company', 'deal'].includes(req.query.entityType)
          ? (req.query.entityType as CustomFieldEntityType)
          : undefined;
      const fields = await listCustomFieldDefinitions(getPool(), entityType, false);
      return sendSuccess(res, fields);
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.post(
  '/custom-fields',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const body = req.body || {};

      const entityType = body.entityType as CustomFieldEntityType;
      const label = typeof body.label === 'string' ? body.label.trim() : '';
      const rawName =
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim()
          : label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      const fieldType = body.type as CustomFieldType;
      const required = Boolean(body.required);
      const options = Array.isArray(body.options)
        ? body.options.map((o: any) => String(o).trim()).filter(Boolean)
        : undefined;

      const fieldErrors: Record<string, string> = {};
      if (!['lead', 'contact', 'company', 'deal'].includes(entityType)) {
        fieldErrors.entityType = 'Choose a valid entity type.';
      }
      if (!label) fieldErrors.label = 'Field label is required.';
      if (!rawName || !/^[a-z][a-z0-9_]{1,60}$/.test(rawName)) {
        fieldErrors.name = 'Field key must start with a letter and contain only lowercase letters, digits, and underscores.';
      }
      if (!['text', 'number', 'date', 'dropdown', 'checkbox'].includes(fieldType)) {
        fieldErrors.type = 'Choose a valid custom field type.';
      }
      if (fieldType === 'dropdown' && (!options || options.length === 0)) {
        fieldErrors.options = 'Dropdown fields require at least one option.';
      }
      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Invalid custom field definition.', fieldErrors);
      }

      const pool = getPool();
      const existing = await queryOne<any>(
        pool,
        `SELECT id, is_archived FROM custom_field_definitions WHERE entity_type = ? AND field_key = ? LIMIT 1`,
        [entityType, rawName]
      );
      if (existing && !existing.is_archived) {
        throw AppError.validation(
          `A custom field with key "${rawName}" already exists on ${entityType}.`,
          { name: 'Field key already exists.' }
        );
      }

      const id = existing ? existing.id : `cf-${crypto.randomUUID()}`;
      if (existing) {
        await executeSql(
          pool,
          `UPDATE custom_field_definitions
           SET label = ?, field_type = ?, is_required = ?, options_json = ?, is_archived = 0
           WHERE id = ?`,
          [label, fieldType, required ? 1 : 0, options ? JSON.stringify(options) : null, id]
        );
      } else {
        await executeSql(
          pool,
          `INSERT INTO custom_field_definitions
            (id, entity_type, field_key, label, field_type, is_required, options_json, is_archived)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
          [id, entityType, rawName, label, fieldType, required ? 1 : 0, options ? JSON.stringify(options) : null]
        );
      }

      await writeAuditLog(pool, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'CustomField',
        entityId: id,
        entityTitle: `${label} (${entityType}.${rawName})`,
        action: 'create',
        newValue: `${fieldType}${required ? ' [required]' : ''}`,
        requestId: req.requestId,
      });

      return sendSuccess(
        res,
        {
          id,
          entityType,
          name: rawName,
          label,
          type: fieldType,
          required,
          options,
        },
        {},
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.delete(
  '/custom-fields/:id',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const existing = await queryOne<any>(
        pool,
        `SELECT * FROM custom_field_definitions WHERE id = ? LIMIT 1`,
        [String(req.params.id)]
      );
      if (!existing) throw AppError.notFound('Custom field definition not found.');

      // Archive definition without destroying historical custom_field_values
      await executeSql(
        pool,
        `UPDATE custom_field_definitions SET is_archived = 1 WHERE id = ?`,
        [String(req.params.id)]
      );

      await writeAuditLog(pool, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'CustomField',
        entityId: existing.id,
        entityTitle: `${existing.label} (${existing.entity_type}.${existing.field_key})`,
        action: 'delete',
        oldValue: 'active',
        newValue: 'archived (historical values preserved)',
        requestId: req.requestId,
      });

      return sendSuccess(res, { id: existing.id, archived: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// REAL FILE ATTACHMENTS (10 MB limit, Magic Byte Validation, Private Storage)
// ============================================================================

function mapAttachmentRowToDto(row: any) {
  return {
    id: row.id,
    fileName: row.original_file_name,
    fileSize: Number(row.file_size),
    fileType: row.mime_type,
    uploadedBy: row.uploaded_by_name,
    uploadedById: row.uploaded_by_id,
    uploadedAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    entityType: row.entity_type,
    entityId: row.entity_id,
    downloadUrl: `/api/v1/attachments/${row.id}/download`,
  };
}

attachmentsCustomFieldsNotificationsRouter.get(
  '/attachments',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : '';
      const entityId = typeof req.query.entityId === 'string' ? req.query.entityId : '';

      if (entityType && entityId) {
        await resolveAndAuthorizeRelatedRecord(pool, actor, { type: entityType, id: entityId });
        const rows = await queryRows<any>(
          pool,
          `SELECT * FROM attachments
           WHERE entity_type = ? AND entity_id = ? AND upload_status = 'committed'
           ORDER BY created_at DESC, id DESC`,
          [entityType, entityId]
        );
        return sendSuccess(res, rows.map(mapAttachmentRowToDto));
      }

      // Scoped list of attachments across all accessible deals, companies, and leads
      const lScope = buildOwnerScopeSql(actor, 'l.owner_id');
      const dScope = buildOwnerScopeSql(actor, 'd.owner_id');
      const compScope = buildOwnerScopeSql(actor, 'comp.owner_id');

      const rows = await queryRows<any>(
        pool,
        `SELECT a.*
         FROM attachments a
         LEFT JOIN leads l ON l.id = a.lead_id
         LEFT JOIN deals d ON d.id = a.deal_id
         LEFT JOIN companies comp ON comp.id = a.company_id
         WHERE a.upload_status = 'committed'
           AND (
             (a.lead_id IS NOT NULL AND l.deleted_at IS NULL AND ${lScope.sql})
             OR (a.deal_id IS NOT NULL AND d.deleted_at IS NULL AND ${dScope.sql})
             OR (a.company_id IS NOT NULL AND comp.deleted_at IS NULL AND ${compScope.sql})
           )
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT 200`,
        [...lScope.params, ...dScope.params, ...compScope.params]
      );

      return sendSuccess(res, rows.map(mapAttachmentRowToDto));
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.post(
  '/attachments',
  requireAuth,
  rateLimit({ bucket: 'file_upload', maxRequests: 40, windowMs: 60_000 }),
  (req, res, next) => {
    upload.single('file')(req, res, (err: any) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new AppError({
              statusCode: 413,
              code: 'PAYLOAD_TOO_LARGE',
              message: `Uploaded file exceeds the 10 MB maximum limit (${MAX_ATTACHMENT_BYTES} bytes).`,
            })
          );
        }
        return next(AppError.badRequest(err.message || 'Multipart upload failed.'));
      }
      next();
    });
  },
  async (req, res, next) => {
    let writtenStorageKey: string | null = null;
    try {
      const actor = req.actor!;
      const entityType = (req.body?.entityType || '') as 'deal' | 'company' | 'lead';
      const entityId = typeof req.body?.entityId === 'string' ? req.body.entityId.trim() : '';

      if (!['deal', 'company', 'lead'].includes(entityType) || !entityId) {
        throw AppError.validation('Valid entityType (deal, company, lead) and entityId are required.');
      }

      // Authorize parent record BEFORE writing bytes to disk
      const related = await resolveAndAuthorizeRelatedRecord(getPool(), actor, {
        type: entityType,
        id: entityId,
      });
      if (!related) {
        throw AppError.notFound('Parent record not found.');
      }

      let fileBuffer: Buffer;
      let originalName: string;
      let mimeType: string;

      if (req.file) {
        fileBuffer = req.file.buffer;
        originalName = req.file.originalname;
        mimeType = req.file.mimetype;
      } else if ((typeof req.body?.contentBase64 === 'string' || typeof req.body?.fileContentBase64 === 'string') && typeof req.body?.fileName === 'string') {
        fileBuffer = Buffer.from(req.body.contentBase64 || req.body.fileContentBase64, 'base64');
        originalName = req.body.fileName;
        mimeType = req.body.fileType || 'application/octet-stream';
      } else {
        throw AppError.badRequest('A real file upload (multipart "file" or contentBase64) is required.');
      }

      const validated = validateUploadedFile({
        originalName,
        mimeType,
        buffer: fileBuffer,
        maxBytes: MAX_ATTACHMENT_BYTES,
      });

      writtenStorageKey = await writePrivateStorageObject(fileBuffer, 'att');

      const created = await withTransaction(async (conn) => {
        const attId = `att-${crypto.randomUUID()}`;
        await executeSql(
          conn,
          `INSERT INTO attachments
            (id, original_file_name, storage_key, file_size, mime_type, upload_status,
             uploaded_by_id, uploaded_by_name, entity_type, entity_id, lead_id, company_id, deal_id)
           VALUES (?, ?, ?, ?, ?, 'committed', ?, ?, ?, ?, ?, ?, ?)`,
          [
            attId,
            validated.sanitizedFileName,
            writtenStorageKey,
            validated.fileSize,
            validated.canonicalMime,
            actor.user.id,
            actor.user.name,
            entityType,
            entityId,
            related.leadId,
            related.companyId,
            related.dealId,
          ]
        );

        await writeAuditLog(conn, {
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: 'Attachment',
          entityId: attId,
          entityTitle: validated.sanitizedFileName,
          action: 'create',
          newValue: `${validated.sanitizedFileName} (${validated.fileSize} bytes on ${entityType}:${entityId})`,
          requestId: req.requestId,
        });

        const row = await queryOne<any>(
          conn,
          `SELECT * FROM attachments WHERE id = ? LIMIT 1`,
          [attId]
        );
        return mapAttachmentRowToDto(row);
      });

      return sendSuccess(res, created, {}, 201);
    } catch (err) {
      if (writtenStorageKey) {
        await deletePrivateStorageObject(writtenStorageKey);
      }
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.get(
  '/attachments/:id/download',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const row = await queryOne<any>(
        pool,
        `SELECT * FROM attachments WHERE id = ? AND upload_status = 'committed' LIMIT 1`,
        [String(req.params.id)]
      );
      if (!row) throw AppError.notFound('Attachment not found.');

      // Re-verify parent record access (and ensure parent is not soft-deleted)
      await resolveAndAuthorizeRelatedRecord(pool, actor, {
        type: row.entity_type,
        id: row.entity_id,
      });

      const fileBytes = await readPrivateStorageObject(row.storage_key);
      res.setHeader('Content-Type', row.mime_type || 'application/octet-stream');
      res.setHeader('Content-Length', String(fileBytes.length));
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(row.original_file_name)}"`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).send(fileBytes);
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.delete(
  '/attachments/:id',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const row = await queryOne<any>(
        pool,
        `SELECT * FROM attachments WHERE id = ? LIMIT 1`,
        [String(req.params.id)]
      );
      if (!row) throw AppError.notFound('Attachment not found.');

      await resolveAndAuthorizeRelatedRecord(pool, actor, {
        type: row.entity_type,
        id: row.entity_id,
      });

      await executeSql(pool, `DELETE FROM attachments WHERE id = ?`, [row.id]);
      await deletePrivateStorageObject(row.storage_key);

      await writeAuditLog(pool, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Attachment',
        entityId: row.id,
        entityTitle: row.original_file_name,
        action: 'delete',
        oldValue: row.original_file_name,
        newValue: 'deleted',
        requestId: req.requestId,
      });

      return sendSuccess(res, { id: row.id, deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// NOTIFICATIONS (Strictly Recipient-Scoped!)
// ============================================================================

function mapNotificationRowToDto(row: any) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    timestamp:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    read: Boolean(row.is_read),
    type: row.type,
    link: row.link || undefined,
  };
}

function notificationScope(actor: import('../../policies/scopePolicy').ActorContext) {
  const parent=buildParentScopeSql(actor,'n');
  const taskParent=buildParentScopeSql(actor,'nt');
  const taskOwner=buildOwnerScopeSql(actor,'nt.assignee_id');
  return {sql:`(${parent.sql} OR (n.entity_type = 'task' AND EXISTS (SELECT 1 FROM tasks nt WHERE nt.id = n.entity_id AND ${taskOwner.sql} AND ${taskParent.sql})))`,params:[...parent.params,...taskOwner.params,...taskParent.params]};
}

attachmentsCustomFieldsNotificationsRouter.get(
  '/notifications',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const scope=notificationScope(actor);
      const rows = await queryRows<any>(
        pool,
        `SELECT n.* FROM notifications n
         WHERE recipient_id = ? AND ${scope.sql}
         ORDER BY created_at DESC, id DESC
         LIMIT 100`,
        [actor.user.id,...scope.params]
      );
      const unreadRow = await queryOne<{ cnt: number }>(
        pool,
        `SELECT COUNT(*) AS cnt FROM notifications n WHERE recipient_id = ? AND is_read = 0 AND ${scope.sql}`,
        [actor.user.id,...scope.params]
      );

      return sendSuccess(res, rows.map(mapNotificationRowToDto), {
        unreadCount: Number(unreadRow?.cnt || 0),
      });
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.get(
  '/notifications/unread-count',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const scope=notificationScope(actor);
      const row = await queryOne<{ cnt: number }>(
        getPool(),
        `SELECT COUNT(*) AS cnt FROM notifications n WHERE recipient_id = ? AND is_read = 0 AND ${scope.sql}`,
        [actor.user.id,...scope.params]
      );
      return sendSuccess(res, { unreadCount: Number(row?.cnt || 0) });
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.patch(
  '/notifications/:id/read',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const resUpdate = await executeSql(
        pool,
        `UPDATE notifications
         SET is_read = 1, read_at = NOW(3)
         WHERE id = ? AND recipient_id = ?`,
        [String(req.params.id), actor.user.id]
      );
      if (resUpdate.affectedRows === 0) {
        throw AppError.notFound('Notification not found.');
      }
      return sendSuccess(res, { id: String(req.params.id), read: true });
    } catch (err) {
      next(err);
    }
  }
);

attachmentsCustomFieldsNotificationsRouter.post(
  '/notifications/read-all',
  requireAuth,
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      await executeSql(
        getPool(),
        `UPDATE notifications
         SET is_read = 1, read_at = NOW(3)
         WHERE recipient_id = ? AND is_read = 0`,
        [actor.user.id]
      );
      return sendSuccess(res, { markedAllRead: true });
    } catch (err) {
      next(err);
    }
  }
);
