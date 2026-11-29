import crypto from 'node:crypto';
import { Router } from 'express';
import { getPool, executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendList, sendSuccess } from '../../core/errors';
import { writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, requireRoles } from '../../middleware/authMiddleware';
import { allocateOrUpdateIdentities } from '../../utils/identity';
import { deletePrivateStorageObject } from '../../integrations/storageAdapter';

export const auditTrashAutomationsRouter = Router();

const RESTORE_WINDOW_MS = 30 * 24 * 3600 * 1000; // 30 days in milliseconds

// ============================================================================
// IMMUTABLE AUDIT LOG (Admin-only Read; No Edit/Delete Endpoints Exist)
// ============================================================================

auditTrashAutomationsRouter.get(
  ['/audit', '/audit-logs'],
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const pool = getPool();
      const page = Math.max(1, Number(req.query.page) || 1);
      const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize) || 100));
      const offset = (page - 1) * pageSize;

      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const action = typeof req.query.action === 'string' ? req.query.action.trim() : 'All';
      const entityType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : 'All';

      const whereClauses: string[] = ['1=1'];
      const params: any[] = [];

      if (action && action !== 'All') {
        whereClauses.push('action = ?');
        params.push(action);
      }
      if (entityType && entityType !== 'All') {
        whereClauses.push('entity_type = ?');
        params.push(entityType);
      }
      if (search) {
        const likeTerm = `%${search}%`;
        whereClauses.push(
          '(actor_name LIKE ? OR entity_type LIKE ? OR entity_title LIKE ? OR old_value LIKE ? OR new_value LIKE ?)'
        );
        params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
      }

      const whereSql = whereClauses.join(' AND ');
      const countRow = await queryOne<{ total: number }>(
        pool,
        `SELECT COUNT(*) AS total FROM audit_logs WHERE ${whereSql}`,
        params
      );
      const total = Number(countRow?.total || 0);

      const rows = await queryRows<any>(
        pool,
        `SELECT * FROM audit_logs
         WHERE ${whereSql}
         ORDER BY timestamp DESC, id DESC
         LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );

      const formatted = rows.map((r) => ({
        id: r.id,
        timestamp: r.timestamp instanceof Date ? r.timestamp.toISOString() : String(r.timestamp),
        actorId: r.actor_id || 'system',
        actorName: r.actor_name,
        entityType: r.entity_type,
        entityId: r.entity_id,
        entityTitle: r.entity_title || undefined,
        action: r.action,
        fieldChanged: r.field_changed || undefined,
        oldValue: r.old_value ?? undefined,
        newValue: r.new_value ?? undefined,
        changes: r.changes_json
          ? typeof r.changes_json === 'string'
            ? JSON.parse(r.changes_json)
            : r.changes_json
          : undefined,
        requestId: r.request_id || undefined,
      }));

      return sendList(res, formatted, { page, pageSize, total });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// 30-DAY TRASH, RESTORE & PERMANENT PURGE (Admin-only)
// ============================================================================

auditTrashAutomationsRouter.get(
  '/trash',
  requireAuth,
  requireRoles('admin'),
  async (_req, res, next) => {
    try {
      const pool = getPool();
      const nowMs = Date.now();

      const [leads, contacts, companies, deals] = await Promise.all([
        queryRows<any>(
          pool,
          `SELECT l.id, l.name, l.company, l.phone, l.email, l.deleted_at, u.name AS deleted_by_name
           FROM leads l LEFT JOIN users u ON u.id = l.deleted_by_id
           WHERE l.deleted_at IS NOT NULL ORDER BY l.deleted_at DESC`
        ),
        queryRows<any>(
          pool,
          `SELECT c.id, c.name, c.company_name, c.phone, c.email, c.deleted_at, u.name AS deleted_by_name
           FROM contacts c LEFT JOIN users u ON u.id = c.deleted_by_id
           WHERE c.deleted_at IS NOT NULL AND c.merged_into_contact_id IS NULL ORDER BY c.deleted_at DESC`
        ),
        queryRows<any>(
          pool,
          `SELECT comp.id, comp.name, comp.industry, comp.deleted_at, u.name AS deleted_by_name
           FROM companies comp LEFT JOIN users u ON u.id = comp.deleted_by_id
           WHERE comp.deleted_at IS NOT NULL ORDER BY comp.deleted_at DESC`
        ),
        queryRows<any>(
          pool,
          `SELECT d.id, d.title, d.value, d.deleted_at, u.name AS deleted_by_name
           FROM deals d LEFT JOIN users u ON u.id = d.deleted_by_id
           WHERE d.deleted_at IS NOT NULL ORDER BY d.deleted_at DESC`
        ),
      ]);

      const buildItem = (
        entityType: 'lead' | 'contact' | 'company' | 'deal',
        row: any,
        title: string
      ) => {
        const deletedMs = new Date(row.deleted_at).getTime();
        const remainingMs = deletedMs + RESTORE_WINDOW_MS - nowMs;
        const daysRemaining = Math.max(0, Math.ceil(remainingMs / (24 * 3600 * 1000)));
        return {
          id: row.id,
          entityType,
          title,
          deletedAt:
            row.deleted_at instanceof Date ? row.deleted_at.toISOString() : String(row.deleted_at),
          deletedBy: row.deleted_by_name || 'Administrator',
          daysRemaining,
          expired: remainingMs <= 0,
          recordData: row,
        };
      };

      const items = [
        ...leads.map((l) => buildItem('lead', l, `${l.name} (${l.company})`)),
        ...contacts.map((c) => buildItem('contact', c, `${c.name} (${c.company_name})`)),
        ...companies.map((c) => buildItem('company', c, c.name)),
        ...deals.map((d) => buildItem('deal', d, `${d.title} (৳ ${d.value})`)),
      ].sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());

      return sendSuccess(res, items);
    } catch (err) {
      next(err);
    }
  }
);

auditTrashAutomationsRouter.post(
  '/trash/:entityType/:id/restore',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const entityType = String(req.params.entityType) as 'lead' | 'contact' | 'company' | 'deal';
      const entityId = String(req.params.id);

      if (!['lead', 'contact', 'company', 'deal'].includes(entityType)) {
        throw AppError.validation('Invalid entityType for trash restore.');
      }

      const tableMap = {
        lead: 'leads',
        contact: 'contacts',
        company: 'companies',
        deal: 'deals',
      } as const;
      const table = tableMap[entityType];

      const restored = await withTransaction(async (conn) => {
        const row = await queryOne<any>(
          conn,
          `SELECT * FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL FOR UPDATE`,
          [entityId]
        );
        if (!row) {
          throw AppError.notFound('Soft-deleted record not found in Trash.');
        }

        const deletedMs = new Date(row.deleted_at).getTime();
        if (Date.now() > deletedMs + RESTORE_WINDOW_MS) {
          throw new AppError({
            statusCode: 409,
            code: 'RESTORE_WINDOW_EXPIRED',
            message: 'The 30-day restore window for this record has expired.',
          });
        }

        // Revalidate owner is active; if previous owner was deactivated, allow reassigning or fallback to current Admin
        let targetOwnerId =
          typeof req.body?.ownerId === 'string' && req.body.ownerId.trim()
            ? req.body.ownerId.trim()
            : row.owner_id;
        const ownerCheck = await queryOne<any>(
          conn,
          `SELECT id, status FROM users WHERE id = ? LIMIT 1`,
          [targetOwnerId]
        );
        if (!ownerCheck || ownerCheck.status !== 'active') {
          targetOwnerId = actor.user.id;
        }

        // Revalidate identity uniqueness for leads and contacts before restoring
        if (entityType === 'lead' && !row.converted_at) {
          await allocateOrUpdateIdentities(conn, {
            canonicalPersonId: row.canonical_person_id,
            primaryName: row.name,
            phone: row.phone,
            email: row.email,
            activeLeadId: row.converted_at ? null : row.id,
            activeContactId: row.converted_contact_id || null,
            actor,
          });
        } else if (entityType === 'contact') {
          await allocateOrUpdateIdentities(conn, {
            canonicalPersonId: row.canonical_person_id,
            primaryName: row.name,
            phone: row.phone || null,
            email: row.email,
            activeContactId: row.id,
            actor,
          });
        }

        await executeSql(
          conn,
          `UPDATE ${table}
           SET deleted_at = NULL, deleted_by_id = NULL, owner_id = ?, version = version + 1
           WHERE id = ?`,
          [targetOwnerId, entityId]
        );

        const title = row.name || row.title || entityId;
        await writeAuditLog(conn, {
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: entityType.charAt(0).toUpperCase() + entityType.slice(1),
          entityId,
          entityTitle: title,
          action: 'restore',
          oldValue: 'soft_deleted',
          newValue: 'active',
          requestId: req.requestId,
        });

        return { id: entityId, entityType, restored: true, ownerId: targetOwnerId };
      });

      return sendSuccess(res, restored);
    } catch (err) {
      next(err);
    }
  }
);

auditTrashAutomationsRouter.delete(
  '/trash/:entityType/:id',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const entityType = String(req.params.entityType) as 'lead' | 'contact' | 'company' | 'deal';
      const entityId = String(req.params.id);

      if (!['lead', 'contact', 'company', 'deal'].includes(entityType)) {
        throw AppError.validation('Invalid entityType for permanent purge.');
      }

      const tableMap = {
        lead: 'leads',
        contact: 'contacts',
        company: 'companies',
        deal: 'deals',
      } as const;
      const table = tableMap[entityType];

      const attachmentsToDelete: string[] = [];

      await withTransaction(async (conn) => {
        const row = await queryOne<any>(
          conn,
          `SELECT * FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL FOR UPDATE`,
          [entityId]
        );
        if (!row) {
          throw AppError.notFound('Soft-deleted record not found in Trash.');
        }

        const attRows = await queryRows<{ storage_key: string }>(
          conn,
          `SELECT storage_key FROM attachments WHERE entity_type = ? AND entity_id = ?`,
          [entityType, entityId]
        );
        for (const a of attRows) {
          attachmentsToDelete.push(a.storage_key);
        }

        // Release identity_registry reservation if not owned by another active entity
        if (entityType === 'lead' || entityType === 'contact') {
          await executeSql(
            conn,
            `DELETE FROM identity_registry
             WHERE canonical_person_id = ? AND active_lead_id IS NULL AND active_contact_id IS NULL`,
            [row.canonical_person_id]
          );
        }

        await executeSql(conn, `DELETE FROM ${table} WHERE id = ?`, [entityId]);

        const title = row.name || row.title || entityId;
        await writeAuditLog(conn, {
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: entityType.charAt(0).toUpperCase() + entityType.slice(1),
          entityId,
          entityTitle: title,
          action: 'purge',
          oldValue: 'soft_deleted',
          newValue: 'permanently_purged',
          requestId: req.requestId,
        });
      });

      for (const key of attachmentsToDelete) {
        await deletePrivateStorageObject(key);
      }

      return sendSuccess(res, { id: entityId, entityType, purged: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// STRUCTURED AUTOMATION RULES (Optional Enhancement Phase - Admin-only)
// ============================================================================

function mapAutomationRowToDto(row: any) {
  return {
    id: row.id,
    name: row.name,
    entityType: row.entity_type,
    triggerType: row.trigger_type,
    whenTrigger: row.when_trigger,
    ifCondition: row.if_condition,
    thenAction: row.then_action,
    enabled: Boolean(row.enabled),
    createdBy: row.created_by_name,
    version: Number(row.version ?? 1),
  };
}

auditTrashAutomationsRouter.get('/automations', requireAuth, async (_req, res, next) => {
  try {
    const rows = await queryRows<any>(
      getPool(),
      `SELECT * FROM automation_rules ORDER BY created_at ASC, id ASC`
    );
    return sendSuccess(res, rows.map(mapAutomationRowToDto));
  } catch (err) {
    next(err);
  }
});

auditTrashAutomationsRouter.post(
  '/automations',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const entityType = body.entityType;
      const whenTrigger = typeof body.whenTrigger === 'string' ? body.whenTrigger.trim() : '';
      const ifCondition = typeof body.ifCondition === 'string' ? body.ifCondition.trim() : '';
      const thenAction = typeof body.thenAction === 'string' ? body.thenAction.trim() : '';

      if (!name || !['lead', 'deal', 'task'].includes(entityType) || !whenTrigger || !ifCondition || !thenAction) {
        throw AppError.validation('Provide name, entityType, whenTrigger, ifCondition, and thenAction.');
      }

      const id = `auto-${crypto.randomUUID()}`;
      const pool = getPool();
      await executeSql(
        pool,
        `INSERT INTO automation_rules
          (id, name, entity_type, trigger_type, when_trigger, if_condition, then_action, enabled, created_by_id, created_by_name, version)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1)`,
        [
          id,
          name,
          entityType,
          body.triggerType || 'structured_rule',
          whenTrigger,
          ifCondition,
          thenAction,
          actor.user.id,
          actor.user.name,
        ]
      );

      await writeAuditLog(pool, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'AutomationRule',
        entityId: id,
        entityTitle: name,
        action: 'create',
        newValue: `WHEN ${whenTrigger} IF ${ifCondition} THEN ${thenAction}`,
        requestId: req.requestId,
      });

      const row = await queryOne<any>(pool, `SELECT * FROM automation_rules WHERE id = ? LIMIT 1`, [
        id,
      ]);
      return sendSuccess(res, mapAutomationRowToDto(row), {}, 201);
    } catch (err) {
      next(err);
    }
  }
);

auditTrashAutomationsRouter.patch(
  '/automations/:id/toggle',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pool = getPool();
      const existing = await queryOne<any>(
        pool,
        `SELECT * FROM automation_rules WHERE id = ? LIMIT 1`,
        [String(req.params.id)]
      );
      if (!existing) throw AppError.notFound('Automation rule not found.');

      const nextEnabled = existing.enabled ? 0 : 1;
      await executeSql(
        pool,
        `UPDATE automation_rules SET enabled = ?, version = version + 1 WHERE id = ?`,
        [nextEnabled, existing.id]
      );

      await writeAuditLog(pool, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'AutomationRule',
        entityId: existing.id,
        entityTitle: existing.name,
        action: 'config_change',
        fieldChanged: 'enabled',
        oldValue: existing.enabled ? 'enabled' : 'disabled',
        newValue: nextEnabled ? 'enabled' : 'disabled',
        requestId: req.requestId,
      });

      const refreshed = await queryOne<any>(
        pool,
        `SELECT * FROM automation_rules WHERE id = ? LIMIT 1`,
        [existing.id]
      );
      return sendSuccess(res, mapAutomationRowToDto(refreshed));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// SYSTEM SETTINGS & HEALTH CHECKS
// ============================================================================

auditTrashAutomationsRouter.get('/settings', requireAuth, async (_req, res, next) => {
  try {
    return sendSuccess(res, {
      currency: 'BDT',
      timezone: 'Asia/Dhaka',
      phoneFormat: '+880',
      taskReminderLeadMinutes: 30,
      maxAttachmentBytes: 10 * 1024 * 1024,
      trashRetentionDays: 30,
    });
  } catch (err) {
    next(err);
  }
});
