import crypto from 'node:crypto';
import { Router } from 'express';
import {
  getPool,
  executeSql,
  queryOne,
  queryRows,
  withTransaction,
  DbExecutor,
} from '../../core/database';
import { AppError, sendList, sendSuccess } from '../../core/errors';
import { enqueueOutboxEvent, writeAuditLog } from '../../core/auditOutbox';
import { requireAuth } from '../../middleware/authMiddleware';
import {
  ActorContext,
  assertCanAccessOwner,
  assertCanAssignOwner,
  buildActorContext,
  buildOwnerScopeSql,
  buildParentScopeSql,
  canAccessOwner,
} from '../../policies/scopePolicy';
import {
  deriveTaskStatus,
  dhakaDateAndTimeToUtc,
  dhakaDateKey,
  isValidDateKey,
  normalizeClockTime,
} from '../../utils/datesAndMoney';
import { sha256Hex } from '../../utils/crypto';

export const dailyWorkRouter = Router();

/**
 * Verifies that an actor has permission to access a related parent record (lead, deal, contact, company)
 * and returns its resolved title, ownerId, and typed foreign key column value.
 */
export async function resolveAndAuthorizeRelatedRecord(
  executor: DbExecutor,
  actor: ActorContext,
  related?: { type?: string; id?: string; title?: string } | null
): Promise<{
  entityType: 'lead' | 'deal' | 'contact' | 'company';
  entityId: string;
  entityTitle: string;
  ownerId: string;
  leadId: string | null;
  dealId: string | null;
  contactId: string | null;
  companyId: string | null;
} | null> {
  if (!related || !related.type || !related.id) return null;
  const type = related.type as 'lead' | 'deal' | 'contact' | 'company';
  const id = String(related.id).trim();

  if (!['lead', 'deal', 'contact', 'company'].includes(type)) {
    throw AppError.validation('Invalid relatedRecord type.');
  }

  const tableMap = {
    lead: { table: 'leads', titleCol: 'name' },
    deal: { table: 'deals', titleCol: 'title' },
    contact: { table: 'contacts', titleCol: 'name' },
    company: { table: 'companies', titleCol: 'name' },
  } as const;

  const spec = tableMap[type];
  const row = await queryOne<any>(
    executor,
    `SELECT id, ${spec.titleCol} AS title, owner_id
     FROM ${spec.table}
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  if (!row) {
    throw AppError.notFound(`Linked ${type} record not found.`);
  }
  assertCanAccessOwner(actor, row.owner_id, `Linked ${type} record not found.`);

  return {
    entityType: type,
    entityId: row.id,
    entityTitle: row.title,
    ownerId: row.owner_id,
    leadId: type === 'lead' ? row.id : null,
    dealId: type === 'deal' ? row.id : null,
    contactId: type === 'contact' ? row.id : null,
    companyId: type === 'company' ? row.id : null,
  };
}

async function authorizeWorkParent(executor: DbExecutor, actor: ActorContext, row: any, recipientId: string) {
  const related = row.entity_type && row.entity_id ? {type: row.entity_type, id: row.entity_id} : undefined;
  const parent = await resolveAndAuthorizeRelatedRecord(executor, actor, related);
  if (!parent) return;
  const recipient = await queryOne<any>(executor, "SELECT * FROM users WHERE id = ? AND status = 'active' LIMIT 1", [recipientId]);
  if (!recipient) throw AppError.validation('Choose an active assignee.');
  const target = await buildActorContext(executor, {id:recipient.id,name:recipient.name,email:recipient.email,avatar:'',role:recipient.role,teamId:recipient.team_id,teamName:'',status:'active',version:Number(recipient.version)},'parent-check','','parent-check');
  if (!canAccessOwner(target,parent.ownerId)) throw AppError.forbidden('The assignee cannot access the linked record.');
}

export function mapActivityRowToDto(row: any) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    actorId: row.actor_id || 'system',
    actorName: row.actor_name || 'System',
    timestamp: row.timestamp instanceof Date ? row.timestamp.toISOString() : String(row.timestamp),
    callOutcome: row.call_outcome || undefined,
    relatedRecord: {
      type: row.entity_type,
      id: row.entity_id,
      title: row.entity_title,
    },
    metadata: row.metadata_json
      ? typeof row.metadata_json === 'string'
        ? JSON.parse(row.metadata_json)
        : row.metadata_json
      : undefined,
  };
}

export function mapTaskRowToDto(row: any, now = new Date()) {
  const dueDateStr =
    row.due_date instanceof Date
      ? row.due_date.toISOString().slice(0, 10)
      : String(row.due_date).slice(0, 10);
  const derivedStatus = deriveTaskStatus(row.status, row.due_at, now);

  return {
    id: row.id,
    title: row.title,
    description: row.description || undefined,
    dueDate: dueDateStr,
    dueTime: row.due_time,
    dueAt: row.due_at instanceof Date ? row.due_at.toISOString() : String(row.due_at),
    status: derivedStatus,
    priority: row.priority,
    type: row.type,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_name || 'Assigned Rep',
    relatedRecord:
      row.entity_type && row.entity_id
        ? {
            type: row.entity_type,
            id: row.entity_id,
            title: row.entity_title || row.entity_id,
          }
        : undefined,
    scheduleVersion: Number(row.schedule_version ?? 1),
    version: Number(row.version ?? 1),
  };
}

export function mapMeetingRowToDto(row: any) {
  const dateStr =
    row.meeting_date instanceof Date
      ? row.meeting_date.toISOString().slice(0, 10)
      : String(row.meeting_date).slice(0, 10);

  return {
    id: row.id,
    title: row.title,
    date: dateStr,
    startTime: row.start_time,
    endTime: row.end_time,
    location: row.location,
    attendeeName: row.attendee_name,
    companyName: row.company_name,
    ownerId: row.owner_id,
    ownerName: row.owner_name || 'Assigned Rep',
    status: row.status,
    outcome: row.outcome || undefined,
    relatedRecord:
      row.entity_type && row.entity_id
        ? {
            type: row.entity_type,
            id: row.entity_id,
            title: row.entity_title || row.entity_id,
          }
        : undefined,
    version: Number(row.version ?? 1),
  };
}

// ============================================================================
// ACTIVITIES & TIMELINES (Strictly Scoped by Related Record Permission!)
// ============================================================================

dailyWorkRouter.get('/activities', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));
    const offset = (page - 1) * pageSize;
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : 'All';
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : '';
    const entityId = typeof req.query.entityId === 'string' ? req.query.entityId.trim() : '';

    // If querying a specific entity timeline, verify access to that entity first
    if (entityType && entityId) {
      await resolveAndAuthorizeRelatedRecord(pool, actor, { type: entityType, id: entityId });
    }

    // Enforce related-record permission via JOINs on leads, deals, contacts, companies
    const lScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const cScope = buildOwnerScopeSql(actor, 'c.owner_id');
    const compScope = buildOwnerScopeSql(actor, 'comp.owner_id');

    const whereClauses: string[] = [
      `(
        (a.lead_id IS NOT NULL AND l.deleted_at IS NULL AND ${lScope.sql})
        OR (a.deal_id IS NOT NULL AND d.deleted_at IS NULL AND ${dScope.sql})
        OR (a.contact_id IS NOT NULL AND c.deleted_at IS NULL AND ${cScope.sql})
        OR (a.company_id IS NOT NULL AND comp.deleted_at IS NULL AND ${compScope.sql})
      )`,
    ];
    const params: any[] = [
      ...lScope.params,
      ...dScope.params,
      ...cScope.params,
      ...compScope.params,
    ];

    if (type && type !== 'All') {
      whereClauses.push('a.type = ?');
      params.push(type);
    }

    if (entityType && entityId) {
      if (entityType === 'lead') {
        whereClauses.push('(a.lead_id = ? OR (a.entity_type = "lead" AND a.entity_id = ?))');
        params.push(entityId, entityId);
      } else if (entityType === 'deal') {
        whereClauses.push('(a.deal_id = ? OR (a.entity_type = "deal" AND a.entity_id = ?))');
        params.push(entityId, entityId);
      } else if (entityType === 'contact') {
        whereClauses.push('(a.contact_id = ? OR (a.entity_type = "contact" AND a.entity_id = ?))');
        params.push(entityId, entityId);
      } else if (entityType === 'company') {
        whereClauses.push('(a.company_id = ? OR (a.entity_type = "company" AND a.entity_id = ?))');
        params.push(entityId, entityId);
      }
    }

    const whereSql = whereClauses.join(' AND ');
    const baseFromSql = `
      FROM activities a
      LEFT JOIN leads l ON l.id = a.lead_id
      LEFT JOIN deals d ON d.id = a.deal_id
      LEFT JOIN contacts c ON c.id = a.contact_id
      LEFT JOIN companies comp ON comp.id = a.company_id
      WHERE ${whereSql}
    `;

    const countRow = await queryOne<{ total: number }>(
      pool,
      `SELECT COUNT(*) AS total ${baseFromSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const rows = await queryRows<any>(
      pool,
      `SELECT a.* ${baseFromSql} ORDER BY a.timestamp DESC, a.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return sendList(res, rows.map(mapActivityRowToDto), { page, pageSize, total });
  } catch (err) {
    next(err);
  }
});

/**
 * Extracts @mentions from text and resolves actual active users who have permission to access the related record.
 */
async function resolveAuthorizedMentions(
  executor: DbExecutor,
  text: string,
  relatedOwnerId: string,
  actorId: string
): Promise<Array<{ id: string; name: string; email: string }>> {
  const matches = text.match(/@([a-zA-Z0-9._-]+)/g);
  if (!matches || matches.length === 0) return [];

  const tokens = Array.from(
    new Set(matches.map((m) => m.slice(1).toLowerCase()).filter(Boolean))
  );

  const activeUsers = await queryRows<any>(
    executor,
    `SELECT u.id, u.name, u.email, u.role, u.team_id, u.status
     FROM users u
     WHERE u.status = 'active'`
  );

  const mentionedUsers: Array<{ id: string; name: string; email: string }> = [];
  for (const u of activeUsers) {
    if (u.id === actorId) continue; // Do not send redundant self-mention notification
    const emailPrefix = String(u.email).split('@')[0].toLowerCase();
    const firstName = String(u.name).split(' ')[0].toLowerCase();
    const fullSlug = String(u.name).toLowerCase().replace(/\s+/g, '');

    if (
      tokens.includes(u.id.toLowerCase()) ||
      tokens.includes(emailPrefix) ||
      tokens.includes(firstName) ||
      tokens.includes(fullSlug)
    ) {
      // Check if this mentioned user is allowed to access the related record
      const targetCtx = await buildActorContext(
        executor,
        {
          id: u.id,
          name: u.name,
          email: u.email,
          avatar: '',
          role: u.role,
          teamId: u.team_id,
          teamName: '',
          status: 'active',
          version: 1,
        },
        'mention-check',
        'csrf',
        'req'
      );
      if (canAccessOwner(targetCtx, relatedOwnerId)) {
        mentionedUsers.push({ id: u.id, name: u.name, email: u.email });
      }
    }
  }

  return mentionedUsers;
}

dailyWorkRouter.post('/activities', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};

    const type = body.type;
    if (!['call', 'meeting', 'email', 'note', 'stage_change', 'lead_created'].includes(type)) {
      throw AppError.validation('Choose a valid activity type.', { type: 'Invalid activity type.' });
    }

    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!description) {
      throw AppError.validation('Activity description is required.', {
        description: 'Enter activity details.',
      });
    }

    const callOutcome =
      type === 'call' && typeof body.callOutcome === 'string' ? body.callOutcome.trim() : null;
    if (type === 'call' && !callOutcome) {
      throw AppError.validation('Call outcome is required for phone call activities.', {
        callOutcome: 'Select a call outcome.',
      });
    }

    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim()
        : type === 'call'
        ? `Call — ${callOutcome}`
        : `${type.toUpperCase()} logged`;

    const created = await withTransaction(async (conn) => {
      const related = await resolveAndAuthorizeRelatedRecord(conn, actor, body.relatedRecord);
      if (!related) {
        throw AppError.validation('A valid accessible relatedRecord is required.', {
          relatedRecord: 'Select a linked lead, contact, company, or deal.',
        });
      }

      const actId = `act-${crypto.randomUUID()}`;
      await executeSql(
        conn,
        `INSERT INTO activities
          (id, type, title, description, actor_id, actor_name, call_outcome,
           entity_type, entity_id, entity_title, lead_id, deal_id, contact_id, company_id, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
        [
          actId,
          type,
          title,
          description,
          actor.user.id,
          actor.user.name,
          callOutcome,
          related.entityType,
          related.entityId,
          related.entityTitle,
          related.leadId,
          related.dealId,
          related.contactId,
          related.companyId,
        ]
      );

      if (related.leadId) {
        await executeSql(
          conn,
          `UPDATE leads SET last_contacted_at = NOW(3), last_activity_at = NOW(3) WHERE id = ?`,
          [related.leadId]
        );
      } else if (related.contactId) {
        await executeSql(
          conn,
          `UPDATE contacts SET last_contacted_at = NOW(3) WHERE id = ?`,
          [related.contactId]
        );
      }

      // Resolve authorized @mentions
      const mentions = await resolveAuthorizedMentions(
        conn,
        description,
        related.ownerId,
        actor.user.id
      );

      for (const mUser of mentions) {
        await executeSql(
          conn,
          `INSERT IGNORE INTO activity_mentions (id, activity_id, mentioned_user_id)
           VALUES (?, ?, ?)`,
          [`mnt-${crypto.randomUUID()}`, actId, mUser.id]
        );

        await enqueueOutboxEvent(conn, 'ACTIVITY_MENTIONS', {
          activityId: actId,
          recipientId: mUser.id,
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: related.entityType,
          entityId: related.entityId,
          entityTitle: related.entityTitle,
          snippet: description.slice(0, 140),
        });
      }

      const row = await queryOne<any>(conn, `SELECT * FROM activities WHERE id = ? LIMIT 1`, [
        actId,
      ]);
      return mapActivityRowToDto(row);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// TASKS & 30-MINUTE REMINDER SCHEDULING
// ============================================================================

dailyWorkRouter.get('/tasks', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    const assigneeFilter = typeof req.query.assigneeId === 'string' ? req.query.assigneeId : 'All';
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : '';
    const entityId = typeof req.query.entityId === 'string' ? req.query.entityId : '';

    const scope = buildOwnerScopeSql(actor, 't.assignee_id');
    const parent = buildParentScopeSql(actor, 't');
    const whereClauses: string[] = [scope.sql, parent.sql];
    const params: any[] = [...scope.params, ...parent.params];

    if (assigneeFilter && assigneeFilter !== 'All') {
      whereClauses.push('t.assignee_id = ?');
      params.push(assigneeFilter);
    }
    if (entityType && entityId) {
      whereClauses.push('t.entity_type = ? AND t.entity_id = ?');
      params.push(entityType, entityId);
    }

    const rows = await queryRows<any>(
      pool,
      `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       INNER JOIN users u ON u.id = t.assignee_id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY t.due_at ASC, t.id ASC`,
      params
    );

    const now = new Date();
    let tasks = rows.map((r) => mapTaskRowToDto(r, now));
    if (statusFilter && statusFilter !== 'all') {
      tasks = tasks.filter((t) => t.status === statusFilter);
    }

    return sendSuccess(res, tasks);
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.post('/tasks', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : null;
    const dueDate = typeof body.dueDate === 'string' ? body.dueDate.trim() : '';
    const rawTime = typeof body.dueTime === 'string' ? body.dueTime.trim() : '';
    const dueTime = normalizeClockTime(rawTime);
    const priority = ['low', 'medium', 'high'].includes(body.priority) ? body.priority : 'medium';
    const type = ['call', 'meeting', 'email', 'follow-up', 'other'].includes(body.type)
      ? body.type
      : 'follow-up';
    const assigneeId =
      typeof body.assigneeId === 'string' && body.assigneeId.trim()
        ? body.assigneeId.trim()
        : actor.user.id;

    const fieldErrors: Record<string, string> = {};
    if (!title) fieldErrors.title = 'Enter a task title.';
    if (!isValidDateKey(dueDate)) fieldErrors.dueDate = 'Choose a valid due date (YYYY-MM-DD).';
    if (!dueTime) fieldErrors.dueTime = 'Choose a valid due time (HH:mm).';

    const dueAt = dhakaDateAndTimeToUtc(dueDate, dueTime);
    if (!dueAt) {
      fieldErrors.dueTime = 'Choose a valid due date and time.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw AppError.validation(
        Object.values(fieldErrors)[0] || 'Invalid task schedule.',
        fieldErrors
      );
    }

    assertCanAssignOwner(actor, assigneeId);

    const created = await withTransaction(async (conn) => {
      const assignee = await queryOne<any>(
        conn,
        `SELECT id, name, email, role, team_id, status FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [assigneeId]
      );
      if (!assignee) {
        throw AppError.validation('Selected assignee is not an active user.', {
          assigneeId: 'Choose an active assignee.',
        });
      }

      const related = await resolveAndAuthorizeRelatedRecord(conn, actor, body.relatedRecord);
      if (related && assignee.id !== actor.user.id) {
        // Also verify that the assignee is allowed to access the linked record!
        const assigneeCtx = await buildActorContext(
          conn,
          {
            id: assignee.id,
            name: assignee.name,
            email: assignee.email,
            avatar: '',
            role: assignee.role,
            teamId: assignee.team_id,
            teamName: '',
            status: 'active',
            version: 1,
          },
          'task-assign-check',
          'csrf',
          req.requestId
        );
        if (!canAccessOwner(assigneeCtx, related.ownerId)) {
          throw AppError.forbidden(
            'Cannot assign a task linked to a record outside the assignee’s permission scope.'
          );
        }
      }

      const taskId = `task-${crypto.randomUUID()}`;
      await executeSql(
        conn,
        `INSERT INTO tasks
          (id, title, description, due_date, due_time, due_at, status, priority, type,
           assignee_id, entity_type, entity_id, entity_title, lead_id, deal_id, contact_id, company_id,
           schedule_version, version, created_by_id)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`,
        [
          taskId,
          title,
          description,
          dueDate,
          dueTime,
          dueAt!,
          priority,
          type,
          assignee.id,
          related?.entityType ?? null,
          related?.entityId ?? null,
          related?.entityTitle ?? null,
          related?.leadId ?? null,
          related?.dealId ?? null,
          related?.contactId ?? null,
          related?.companyId ?? null,
          actor.user.id,
        ]
      );

      // Schedule 30-minute reminder via transactional outbox if dueAt is in the future
      const nowMs = Date.now();
      const dueMs = dueAt!.getTime();
      if (dueMs > nowMs) {
        const reminderMs = Math.max(nowMs, dueMs - 30 * 60 * 1000);
        await enqueueOutboxEvent(
          conn,
          'TASK_REMINDER_SCHEDULE',
          {
            taskId,
            scheduleVersion: 1,
            assigneeId: assignee.id,
            dueAt: dueAt!.toISOString(),
          },
          new Date(reminderMs)
        );
      }

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Task',
        entityId: taskId,
        entityTitle: title,
        action: 'create',
        newValue: `${title} (due ${dueDate} ${dueTime})`,
        requestId: req.requestId,
      });

      const row = await queryOne<any>(
        conn,
        `SELECT t.*, u.name AS assignee_name FROM tasks t INNER JOIN users u ON u.id = t.assignee_id WHERE t.id = ? LIMIT 1`,
        [taskId]
      );
      return mapTaskRowToDto(row);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.patch('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const taskId = String(req.params.id);
    const body = req.body || {};

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM tasks WHERE id = ? FOR UPDATE`,
        [taskId]
      );
      if (!existing) throw AppError.notFound('Task no longer exists.');
      assertCanAccessOwner(actor, existing.assignee_id, 'Task no longer exists.');

      if (body.version === undefined || Number(body.version) !== Number(existing.version)) throw AppError.versionConflict(Number(existing.version));
      const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
      const nextDesc =
        body.description !== undefined ? String(body.description).trim() : existing.description;
      const existingDateStr =
        existing.due_date instanceof Date
          ? existing.due_date.toISOString().slice(0, 10)
          : String(existing.due_date).slice(0, 10);
      const nextDate = body.dueDate !== undefined ? String(body.dueDate).trim() : existingDateStr;
      const nextTime =
        body.dueTime !== undefined
          ? normalizeClockTime(String(body.dueTime))
          : existing.due_time;
      const nextPriority =
        body.priority !== undefined && ['low', 'medium', 'high'].includes(body.priority)
          ? body.priority
          : existing.priority;
      const nextType =
        body.type !== undefined &&
        ['call', 'meeting', 'email', 'follow-up', 'other'].includes(body.type)
          ? body.type
          : existing.type;
      const nextAssigneeId =
        body.assigneeId !== undefined ? String(body.assigneeId).trim() : existing.assignee_id;
      const nextStoredStatus =
        body.status === 'completed'
          ? 'completed'
          : body.status === 'pending' || body.status === 'overdue'
          ? 'pending'
          : existing.status;

      const fieldErrors: Record<string, string> = {};
      if (!nextTitle) fieldErrors.title = 'Enter a task title.';
      if (!isValidDateKey(nextDate)) fieldErrors.dueDate = 'Choose a valid due date.';
      if (!nextTime) fieldErrors.dueTime = 'Choose a valid due time.';
      const nextDueAt = dhakaDateAndTimeToUtc(nextDate, nextTime);
      if (!nextDueAt) fieldErrors.dueTime = 'Choose a valid due date and time.';

      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation(
          Object.values(fieldErrors)[0] || 'Invalid task update.',
          fieldErrors
        );
      }

      if (nextAssigneeId !== existing.assignee_id) {
        assertCanAssignOwner(actor, nextAssigneeId);
      }

      await authorizeWorkParent(conn, actor, existing, nextAssigneeId);
      const scheduleChanged =
        nextDate !== existingDateStr ||
        nextTime !== existing.due_time ||
        nextAssigneeId !== existing.assignee_id ||
        nextStoredStatus !== existing.status;

      const nextScheduleVersion = scheduleChanged
        ? Number(existing.schedule_version) + 1
        : Number(existing.schedule_version);

      await executeSql(
        conn,
        `UPDATE tasks
         SET title = ?, description = ?, due_date = ?, due_time = ?, due_at = ?,
             status = ?, completed_at = ?, priority = ?, type = ?, assignee_id = ?,
             schedule_version = ?, version = version + 1
         WHERE id = ?`,
        [
          nextTitle,
          nextDesc,
          nextDate,
          nextTime,
          nextDueAt!,
          nextStoredStatus,
          nextStoredStatus === 'completed' ? new Date() : null,
          nextPriority,
          nextType,
          nextAssigneeId,
          nextScheduleVersion,
          taskId,
        ]
      );

      if (scheduleChanged) {
        // Invalidate previous schedule deliveries
        await executeSql(
          conn,
          `UPDATE task_reminder_deliveries
           SET status = 'cancelled'
           WHERE task_id = ? AND schedule_version < ? AND status = 'pending'`,
          [taskId, nextScheduleVersion]
        );

        if (nextStoredStatus !== 'completed' && nextDueAt!.getTime() > Date.now()) {
          const reminderMs = Math.max(Date.now(), nextDueAt!.getTime() - 30 * 60 * 1000);
          await enqueueOutboxEvent(
            conn,
            'TASK_REMINDER_SCHEDULE',
            {
              taskId,
              scheduleVersion: nextScheduleVersion,
              assigneeId: nextAssigneeId,
              dueAt: nextDueAt!.toISOString(),
            },
            new Date(reminderMs)
          );
        }
      }

      const row = await queryOne<any>(
        conn,
        `SELECT t.*, u.name AS assignee_name FROM tasks t INNER JOIN users u ON u.id = t.assignee_id WHERE t.id = ? LIMIT 1`,
        [taskId]
      );
      return mapTaskRowToDto(row);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.post('/tasks/:id/toggle', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const taskId = String(req.params.id);

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM tasks WHERE id = ? FOR UPDATE`,
        [taskId]
      );
      if (!existing) throw AppError.notFound('Task not found.');
      assertCanAccessOwner(actor, existing.assignee_id, 'Task not found.');

      if (req.body?.version === undefined || Number(req.body.version) !== Number(existing.version)) throw AppError.versionConflict(Number(existing.version));
      await authorizeWorkParent(conn, actor, existing, existing.assignee_id);
      const nextStatus = existing.status === 'completed' ? 'pending' : 'completed';
      const nextScheduleVersion = Number(existing.schedule_version) + 1;

      await executeSql(
        conn,
        `UPDATE tasks
         SET status = ?, completed_at = ?, schedule_version = ?, version = version + 1
         WHERE id = ?`,
        [
          nextStatus,
          nextStatus === 'completed' ? new Date() : null,
          nextScheduleVersion,
          taskId,
        ]
      );

      if (nextStatus === 'pending') {
        const due = new Date(existing.due_at);
        await enqueueOutboxEvent(conn, 'TASK_REMINDER_SCHEDULE', {taskId, scheduleVersion:nextScheduleVersion, assigneeId:existing.assignee_id}, new Date(Math.max(Date.now(), due.getTime()-30*60*1000)));
      }
      if (nextStatus === 'completed') {
        await executeSql(
          conn,
          `UPDATE task_reminder_deliveries
           SET status = 'cancelled'
           WHERE task_id = ? AND status = 'pending'`,
          [taskId]
        );
      }

      const row = await queryOne<any>(
        conn,
        `SELECT t.*, u.name AS assignee_name FROM tasks t INNER JOIN users u ON u.id = t.assignee_id WHERE t.id = ? LIMIT 1`,
        [taskId]
      );
      return mapTaskRowToDto(row);
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.delete('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const taskId = String(req.params.id);

    await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM tasks WHERE id = ? FOR UPDATE`,
        [taskId]
      );
      if (!existing) throw AppError.notFound('Task not found.');
      assertCanAccessOwner(actor, existing.assignee_id, 'Task not found.');

      await executeSql(conn, `DELETE FROM tasks WHERE id = ?`, [taskId]);
    });

    return sendSuccess(res, { id: taskId, deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// MEETINGS & IDEMPOTENT OUTCOME LOGGING
// ============================================================================

dailyWorkRouter.get('/meetings', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const scope = buildOwnerScopeSql(actor, 'm.owner_id');
    const parent = buildParentScopeSql(actor, 'm');

    const rows = await queryRows<any>(
      pool,
      `SELECT m.*, u.name AS owner_name
       FROM meetings m
       INNER JOIN users u ON u.id = m.owner_id
       WHERE ${scope.sql} AND ${parent.sql}
       ORDER BY m.start_at ASC, m.id ASC`,
      [...scope.params, ...parent.params]
    );

    return sendSuccess(res, rows.map(mapMeetingRowToDto));
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.post('/meetings', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '';
    const endTime = typeof body.endTime === 'string' ? body.endTime.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const attendeeName = typeof body.attendeeName === 'string' ? body.attendeeName.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const ownerId =
      typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : actor.user.id;

    const fieldErrors: Record<string, string> = {};
    if (!title) fieldErrors.title = 'Meeting title is required.';
    if (!isValidDateKey(date)) fieldErrors.date = 'Choose a valid meeting date (YYYY-MM-DD).';
    const startAt = dhakaDateAndTimeToUtc(date, startTime);
    const endAt = dhakaDateAndTimeToUtc(date, endTime);
    if (!startAt) fieldErrors.startTime = 'Choose a valid start time.';
    if (!endAt) fieldErrors.endTime = 'Choose a valid end time.';
    if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
      fieldErrors.endTime = 'Meeting end time must be after start time on the same day.';
    }
    if (!location) fieldErrors.location = 'Location is required.';
    if (!attendeeName) fieldErrors.attendeeName = 'Attendee name is required.';
    if (!companyName) fieldErrors.companyName = 'Company name is required.';

    if (Object.keys(fieldErrors).length > 0) {
      throw AppError.validation('Please check the meeting schedule details.', fieldErrors);
    }

    assertCanAssignOwner(actor, ownerId);

    const created = await withTransaction(async (conn) => {
      const related = await resolveAndAuthorizeRelatedRecord(conn, actor, body.relatedRecord);
      await authorizeWorkParent(conn, actor, {entity_type:related?.entityType, entity_id:related?.entityId}, ownerId);
      const mtgId = `mtg-${crypto.randomUUID()}`;

      await executeSql(
        conn,
        `INSERT INTO meetings
          (id, title, meeting_date, start_time, end_time, start_at, end_at,
           location, attendee_name, company_name, owner_id, status,
           entity_type, entity_id, entity_title, lead_id, deal_id, contact_id, company_id, version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          mtgId,
          title,
          date,
          startTime,
          endTime,
          startAt!,
          endAt!,
          location,
          attendeeName,
          companyName,
          ownerId,
          related?.entityType ?? null,
          related?.entityId ?? null,
          related?.entityTitle ?? null,
          related?.leadId ?? null,
          related?.dealId ?? null,
          related?.contactId ?? null,
          related?.companyId ?? null,
        ]
      );

      const row = await queryOne<any>(
        conn,
        `SELECT m.*, u.name AS owner_name FROM meetings m INNER JOIN users u ON u.id = m.owner_id WHERE m.id = ? LIMIT 1`,
        [mtgId]
      );
      return mapMeetingRowToDto(row);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

dailyWorkRouter.post('/meetings/:id/outcome', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const meetingId = String(req.params.id);
    const outcome = typeof req.body?.outcome === 'string' ? req.body.outcome.trim() : '';

    if (!outcome) {
      throw AppError.validation('Meeting outcome summary is required.', {
        outcome: 'Enter the meeting outcome.',
      });
    }

    const updated = await withTransaction(async (conn) => {
      const mtg = await queryOne<any>(
        conn,
        `SELECT * FROM meetings WHERE id = ? FOR UPDATE`,
        [meetingId]
      );
      if (!mtg) throw AppError.notFound('Meeting not found.');
      assertCanAccessOwner(actor, mtg.owner_id, 'Meeting not found.');

      await authorizeWorkParent(conn, actor, mtg, mtg.owner_id);
      const isAlreadySameOutcome = mtg.status === 'completed' && mtg.outcome === outcome;

      if (!isAlreadySameOutcome) {
        await executeSql(
          conn,
          `UPDATE meetings
           SET status = 'completed', outcome = ?, outcome_logged_at = NOW(3), version = version + 1
           WHERE id = ?`,
          [outcome, meetingId]
        );

        // Idempotent timeline logging: retries with the same outcome do not duplicate timeline entries
        if (mtg.entity_type && mtg.entity_id) {
          const dedupKey = `mtg_outcome:${meetingId}:${sha256Hex(outcome).slice(0, 24)}`;
          await executeSql(
            conn,
            `INSERT IGNORE INTO activities
              (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title,
               lead_id, deal_id, contact_id, company_id, idempotency_key, timestamp)
             VALUES (?, 'meeting', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
            [
              `act-${crypto.randomUUID()}`,
              `Meeting Completed — ${mtg.title}`,
              outcome,
              actor.user.id,
              actor.user.name,
              mtg.entity_type,
              mtg.entity_id,
              mtg.entity_title || mtg.company_name,
              mtg.lead_id,
              mtg.deal_id,
              mtg.contact_id,
              mtg.company_id,
              dedupKey,
            ]
          );
        }
      }

      const row = await queryOne<any>(
        conn,
        `SELECT m.*, u.name AS owner_name FROM meetings m INNER JOIN users u ON u.id = m.owner_id WHERE m.id = ? LIMIT 1`,
        [meetingId]
      );
      return {
        ...mapMeetingRowToDto(row),
        idempotent: isAlreadySameOutcome,
      };
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// MY DAY AGENDA (GET /api/v1/my-day?date=YYYY-MM-DD)
// ============================================================================

dailyWorkRouter.get('/my-day', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const now = new Date();
    const todayKey = dhakaDateKey(now);
    const requestedDate =
      typeof req.query.date === 'string' && req.query.date.trim()
        ? req.query.date.trim()
        : todayKey;

    if (!isValidDateKey(requestedDate)) {
      throw AppError.validation('Choose a valid agenda date (YYYY-MM-DD).', {
        date: 'Invalid date.',
      });
    }

    const taskScope = buildOwnerScopeSql(actor, 't.assignee_id');
    const mtgScope = buildOwnerScopeSql(actor, 'm.owner_id');
    const taskParent = buildParentScopeSql(actor, 't');
    const mtgParent = buildParentScopeSql(actor, 'm');

    const dateTaskRows = await queryRows<any>(
      pool,
      `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       INNER JOIN users u ON u.id = t.assignee_id
       WHERE t.due_date = ? AND ${taskScope.sql} AND ${taskParent.sql}
       ORDER BY t.due_time ASC, t.id ASC`,
      [requestedDate, ...taskScope.params, ...taskParent.params]
    );

    const overdueTaskRows = await queryRows<any>(
      pool,
      `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       INNER JOIN users u ON u.id = t.assignee_id
       WHERE t.status != 'completed' AND t.due_at < NOW(3) AND ${taskScope.sql} AND ${taskParent.sql}
       ORDER BY t.due_at ASC, t.id ASC`,
      [...taskScope.params, ...taskParent.params]
    );

    const meetingRows = await queryRows<any>(
      pool,
      `SELECT m.*, u.name AS owner_name
       FROM meetings m
       INNER JOIN users u ON u.id = m.owner_id
       WHERE m.meeting_date = ? AND m.status != 'cancelled' AND ${mtgScope.sql} AND ${mtgParent.sql}
       ORDER BY m.start_at ASC, m.id ASC`,
      [requestedDate, ...mtgScope.params, ...mtgParent.params]
    );

    return sendSuccess(res, {
      date: requestedDate,
      selectedDate: requestedDate,
      todayDate: todayKey,
      serverNow: now.toISOString(),
      timezone: 'Asia/Dhaka',
      tasksForDate: dateTaskRows.map((r) => mapTaskRowToDto(r, now)),
      overdueTasks: overdueTaskRows.map((r) => mapTaskRowToDto(r, now)),
      meetingsForDate: meetingRows.map(mapMeetingRowToDto),
    });
  } catch (err) {
    next(err);
  }
});
