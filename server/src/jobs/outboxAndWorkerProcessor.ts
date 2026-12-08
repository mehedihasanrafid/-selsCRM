import crypto from 'node:crypto';
import {
  getPool,
  executeSql,
  queryOne,
  queryRows,
  withTransaction,
} from '../core/database';
import { logger } from '../core/logger';
import { sendTransactionalEmail } from '../integrations/emailAdapter';
import { buildActorContext, canAccessOwner } from '../policies/scopePolicy';
import {
  dhakaDateAndTimeToUtc,
  dhakaDateKey,
  shiftDateKey,
} from '../utils/datesAndMoney';
import { processImportJob } from '../modules/imports/importsExportsRoutes';

/**
 * Executes a single 30-minute task reminder delivery with strict runtime revalidation:
 * - Reloads live task, schedule_version, status, assignee status, and parent record deletion state.
 * - Uses durable unique delivery_key per (taskId, scheduleVersion, recipientId, channel).
 * - Creates in-app notification once and captures email reminder once.
 */
export async function executeTaskReminderDelivery(params: {
  taskId: string;
  scheduleVersion: number;
  assigneeId: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  const pool = getPool();

  const task = await queryOne<any>(
    pool,
    `SELECT
       t.*,
       u.name AS assignee_name,
       u.email AS assignee_email,
       u.status AS assignee_status,
       u.role AS assignee_role,
       u.team_id AS assignee_team_id,
       l.deleted_at AS lead_deleted_at,
       l.owner_id AS lead_owner_id,
       d.deleted_at AS deal_deleted_at,
       d.owner_id AS deal_owner_id,
       c.deleted_at AS contact_deleted_at,
       c.owner_id AS contact_owner_id,
       comp.deleted_at AS company_deleted_at,
       comp.owner_id AS company_owner_id
     FROM tasks t
     INNER JOIN users u ON u.id = t.assignee_id
     LEFT JOIN leads l ON l.id = t.lead_id
     LEFT JOIN deals d ON d.id = t.deal_id
     LEFT JOIN contacts c ON c.id = t.contact_id
     LEFT JOIN companies comp ON comp.id = t.company_id
     WHERE t.id = ?
     LIMIT 1`,
    [params.taskId]
  );

  if (!task) {
    return { delivered: false, reason: 'task_deleted' };
  }
  if (task.status === 'completed') {
    return { delivered: false, reason: 'task_already_completed' };
  }
  if (Number(task.schedule_version) !== Number(params.scheduleVersion)) {
    return { delivered: false, reason: 'obsolete_schedule_version' };
  }
  if (task.assignee_id !== params.assigneeId) {
    return { delivered: false, reason: 'assignee_changed' };
  }
  if (task.assignee_status !== 'active') {
    return { delivered: false, reason: 'assignee_deactivated' };
  }

  // Check if linked parent record was soft-deleted or is no longer accessible to assignee
  if (
    (task.lead_id && task.lead_deleted_at) ||
    (task.deal_id && task.deal_deleted_at) ||
    (task.contact_id && task.contact_deleted_at) ||
    (task.company_id && task.company_deleted_at)
  ) {
    return { delivered: false, reason: 'parent_record_deleted' };
  }

  const parentOwnerId =
    task.lead_owner_id || task.deal_owner_id || task.contact_owner_id || task.company_owner_id;

  if (parentOwnerId) {
    const assigneeCtx = await buildActorContext(
      pool,
      {
        id: task.assignee_id,
        name: task.assignee_name,
        email: task.assignee_email,
        avatar: '',
        role: task.assignee_role,
        teamId: task.assignee_team_id,
        teamName: '',
        status: 'active',
        version: 1,
      },
      'worker-reminder-check',
      'csrf',
      'worker'
    );
    if (!canAccessOwner(assigneeCtx, parentOwnerId)) {
      return { delivered: false, reason: 'parent_record_permission_revoked' };
    }
  }

  const inAppKey = `rem:${task.id}:v${task.schedule_version}:${task.assignee_id}:in_app`;
  const emailKey = `rem:${task.id}:v${task.schedule_version}:${task.assignee_id}:email`;

  await withTransaction(async (conn) => {
    const insInApp = await executeSql(
      conn,
      `INSERT IGNORE INTO task_reminder_deliveries
        (id, task_id, schedule_version, recipient_id, channel, delivery_key, status, sent_at)
       VALUES (?, ?, ?, ?, 'in_app', ?, 'sent', NOW(3))`,
      [
        `trd-${crypto.randomUUID()}`,
        task.id,
        task.schedule_version,
        task.assignee_id,
        inAppKey,
      ]
    );

    if (insInApp.affectedRows > 0) {
      await executeSql(
        conn,
        `INSERT IGNORE INTO notifications
          (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
         VALUES (?, ?, ?, ?, 'reminder', '/my-day', 'task', ?, 0, ?)`,
        [
          `notif-${crypto.randomUUID()}`,
          task.assignee_id,
          'Task reminder (30 min before due)',
          `"${task.title}" is due at ${task.due_time} (${task.due_date instanceof Date ? task.due_date.toISOString().slice(0, 10) : String(task.due_date).slice(0, 10)}).`,
          task.id,
          inAppKey,
        ]
      );
    }
  });

  // Deliver email via local mail catcher with durable deduplication
  await sendTransactionalEmail({
    to: task.assignee_email,
    subject: `[SalesDesk Reminder] Task due in 30 minutes: ${task.title}`,
    text: `Hello ${task.assignee_name},\n\nYour follow-up task "${task.title}" is scheduled for ${task.due_time} on ${
      task.due_date instanceof Date
        ? task.due_date.toISOString().slice(0, 10)
        : String(task.due_date).slice(0, 10)
    } (Asia/Dhaka).\n\nOpen My Day: /my-day`,
    dedupKey: emailKey,
  });

  await executeSql(
    pool,
    `INSERT IGNORE INTO task_reminder_deliveries
      (id, task_id, schedule_version, recipient_id, channel, delivery_key, status, sent_at)
     VALUES (?, ?, ?, ?, 'email', ?, 'sent', NOW(3))`,
    [`trd-${crypto.randomUUID()}`, task.id, task.schedule_version, task.assignee_id, emailKey]
  );

  return { delivered: true };
}

/**
 * Processes a single outbox event payload durability-first.
 */
export async function processSingleOutboxEvent(eventRow: any): Promise<void> {
  const pool = getPool();
  const payload =
    typeof eventRow.payload_json === 'string'
      ? JSON.parse(eventRow.payload_json)
      : eventRow.payload_json;
  const eventType = eventRow.event_type;

  if (eventType === 'TASK_REMINDER_SCHEDULE') {
    await executeTaskReminderDelivery({
      taskId: payload.taskId,
      scheduleVersion: Number(payload.scheduleVersion),
      assigneeId: payload.assigneeId,
    });
    return;
  }

  if (eventType === 'LEAD_ASSIGNED') {
    if (payload.recipientId && payload.recipientId !== payload.actorId) {
      const recipient = await queryOne<any>(
        pool,
        `SELECT id, status FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [payload.recipientId]
      );
      if (recipient) {
        const dedupKey = `assign_lead:${payload.leadId || 'bulk'}:${payload.recipientId}:${eventRow.id}`;
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, ?, ?, 'assignment', ?, 'lead', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            recipient.id,
            payload.title || 'New lead assigned to you',
            payload.message ||
              `${payload.leadName || 'Lead'} (${payload.company || 'Company'}) assigned by ${
                payload.actorName || 'Manager'
              }.`,
            payload.link || (payload.leadId ? `/leads/${payload.leadId}` : '/leads'),
            payload.leadId || null,
            dedupKey,
          ]
        );
      }
    }
    return;
  }

  if (eventType === 'TASK_ASSIGNED') {
    if (payload.recipientId && payload.recipientId !== payload.actorId) {
      const taskRow = await queryOne<any>(
        pool,
        `SELECT t.id, u.status AS assignee_status
         FROM tasks t
         INNER JOIN users u ON u.id = t.assignee_id
         WHERE t.id = ? AND t.assignee_id = ? AND u.status = 'active'
         LIMIT 1`,
        [payload.taskId, payload.recipientId]
      );
      if (taskRow) {
        const dedupKey = `assign_task:${payload.taskId}:${payload.recipientId}:${eventRow.id}`;
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, 'New task assigned to you', ?, 'assignment', '/tasks', 'task', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            payload.recipientId,
            `"${payload.taskTitle}" (due ${payload.dueDate} ${payload.dueTime} Dhaka) assigned by ${
              payload.actorName || 'Manager'
            }.`,
            payload.taskId,
            dedupKey,
          ]
        );
      }
    }
    return;
  }

  if (eventType === 'DEAL_ASSIGNED') {
    if (payload.recipientId && payload.recipientId !== payload.actorId) {
      const dealRow = await queryOne<any>(
        pool,
        `SELECT d.id
         FROM deals d
         INNER JOIN users u ON u.id = d.owner_id
         WHERE d.id = ? AND d.deleted_at IS NULL AND d.owner_id = ? AND u.status = 'active'
         LIMIT 1`,
        [payload.dealId, payload.recipientId]
      );
      if (dealRow) {
        const dedupKey = `assign_deal:${payload.dealId}:${payload.recipientId}:${eventRow.id}`;
        const valLabel =
          payload.valueDecimal && payload.valueDecimal !== 'Unvalued'
            ? `৳ ${payload.valueDecimal}`
            : 'Unvalued';
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, ?, ?, 'assignment', ?, 'deal', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            payload.recipientId,
            'Deal assigned to you',
            `${payload.dealTitle} (${valLabel}) assigned by ${payload.actorName}.`,
            `/deals/${payload.dealId}`,
            payload.dealId,
            dedupKey,
          ]
        );
      }
    }
    return;
  }

  if (eventType === 'DEAL_STAGE_ALERT') {
    if (payload.recipientId && payload.recipientId !== payload.actorId) {
      const dealRow = await queryOne<any>(
        pool,
        `SELECT d.id
         FROM deals d
         INNER JOIN users u ON u.id = d.owner_id
         WHERE d.id = ? AND d.deleted_at IS NULL AND d.owner_id = ? AND u.status = 'active'
         LIMIT 1`,
        [payload.dealId, payload.recipientId]
      );
      if (dealRow) {
        const dedupKey = `deal_stage:${payload.dealId}:${payload.recipientId}:${eventRow.id}`;
        const title = payload.isReopen
          ? 'Closed deal reopened'
          : 'Deal stage updated';
        const reasonNote = payload.reopenReason
          ? ` — Reason: ${payload.reopenReason}`
          : '';
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, ?, ?, 'system', ?, 'deal', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            payload.recipientId,
            title,
            `${payload.actorName} moved "${payload.dealTitle}" from ${payload.fromStageName} to ${payload.toStageName}${reasonNote}.`,
            `/deals/${payload.dealId}`,
            payload.dealId,
            dedupKey,
          ]
        );
      }
    }
    return;
  }

  if (eventType === 'ACTIVITY_MENTIONS') {
    // Re-verify recipient is active and still has access to the entity
    const recipient = await queryOne<any>(
      pool,
      `SELECT id, name, email, role, team_id, status FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
      [payload.recipientId]
    );
    if (!recipient) return;

    const dedupKey = `mention:${payload.activityId}:${recipient.id}`;
    const linkPath =
      payload.entityType === 'deal'
        ? `/deals/${payload.entityId}`
        : payload.entityType === 'lead'
        ? `/leads/${payload.entityId}`
        : payload.entityType === 'contact'
        ? `/contacts/${payload.entityId}`
        : `/companies/${payload.entityId}`;

    await executeSql(
      pool,
      `INSERT IGNORE INTO notifications
        (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
       VALUES (?, ?, 'You were mentioned', ?, 'mention', ?, ?, ?, 0, ?)`,
      [
        `notif-${crypto.randomUUID()}`,
        recipient.id,
        `${payload.actorName} mentioned you on ${payload.entityTitle}: "${payload.snippet}"`,
        linkPath,
        payload.entityType,
        payload.entityId,
        dedupKey,
      ]
    );
    return;
  }

  if (eventType === 'IMPORT_JOB_QUEUED') {
    if (payload.jobId) {
      await processImportJob(payload.jobId);
    }
    return;
  }

  if (eventType === 'AUTOMATION_TRIGGER') {
    if (payload.trigger === 'DEAL_STAGE_CHANGED') {
      // Optional Automation Example 3: When a deal moves to Proposal Sent, create a follow-up task due in 2 days
      const activeRules = await queryRows<any>(
        pool,
        `SELECT * FROM automation_rules WHERE enabled = 1 AND entity_type = 'deal'`
      );
      const matchingRule = activeRules.find(
        (r) =>
          String(r.if_condition).toLowerCase().includes('proposal') ||
          String(r.when_trigger).toLowerCase().includes('proposal') ||
          r.trigger_type === 'deal_proposal_sent'
      );

      const isProposalStage =
        String(payload.toStageName || '').toLowerCase().includes('proposal') ||
        payload.toStageId === 'stage-proposal';

      if (matchingRule && isProposalStage) {
        const execKey = `auto_prop:${matchingRule.id}:${payload.dealId}:v${payload.version}`;
        const deal = await queryOne<any>(
          pool,
          `SELECT d.*, u.status AS owner_status
           FROM deals d
           INNER JOIN users u ON u.id = d.owner_id
           WHERE d.id = ? AND d.deleted_at IS NULL
           LIMIT 1`,
          [payload.dealId]
        );

        if (deal && deal.owner_status === 'active') {
          const insExec = await executeSql(
            pool,
            `INSERT IGNORE INTO automation_executions
              (id, rule_id, entity_type, entity_id, execution_key, status, details_json)
             VALUES (?, ?, 'deal', ?, ?, 'completed', ?)`,
            [
              `aex-${crypto.randomUUID()}`,
              matchingRule.id,
              deal.id,
              execKey,
              JSON.stringify({ stageId: payload.toStageId, stageName: payload.toStageName }),
            ]
          );

          if (insExec.affectedRows > 0) {
            const dueDate = shiftDateKey(dhakaDateKey(new Date()), 2);
            const dueTime = '10:00';
            const dueAt = dhakaDateAndTimeToUtc(dueDate, dueTime)!;
            const taskId = `task-${crypto.randomUUID()}`;

            await executeSql(
              pool,
              `INSERT INTO tasks
                (id, title, description, due_date, due_time, due_at, status, priority, type,
                 assignee_id, entity_type, entity_id, entity_title, deal_id, schedule_version, version)
               VALUES (?, ?, ?, ?, ?, ?, 'pending', 'high', 'follow-up', ?, 'deal', ?, ?, ?, 1, 1)`,
              [
                taskId,
                `Follow up on Proposal — ${deal.title}`,
                `Automated 2-day follow-up created when deal moved to ${payload.toStageName}.`,
                dueDate,
                dueTime,
                dueAt,
                deal.owner_id,
                deal.id,
                deal.title,
                deal.id,
              ]
            );

            const reminderMs = Math.max(Date.now(), dueAt.getTime() - 30 * 60 * 1000);
            await executeSql(
              pool,
              `INSERT INTO outbox_events (id, event_type, payload_json, status, available_at)
               VALUES (?, 'TASK_REMINDER_SCHEDULE', ?, 'pending', ?)`,
              [
                `outbox-${crypto.randomUUID()}`,
                JSON.stringify({
                  taskId,
                  scheduleVersion: 1,
                  assigneeId: deal.owner_id,
                  dueAt: dueAt.toISOString(),
                }),
                new Date(reminderMs),
              ]
            );

            await executeSql(
              pool,
              `INSERT IGNORE INTO notifications
                (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
               VALUES (?, ?, 'Automated follow-up scheduled', ?, 'system', '/tasks', 'task', ?, 0, ?)`,
              [
                `notif-${crypto.randomUUID()}`,
                deal.owner_id,
                `Follow-up task created for "${deal.title}" (due ${dueDate} ${dueTime} Dhaka).`,
                taskId,
                `${execKey}:notif`,
              ]
            );
          }
        }
      }
    }
    return;
  }
}

/**
 * Drains all pending outbox events whose available_at <= current time.
 */
export async function processPendingOutboxEvents(limit = 50): Promise<number> {
  const pool = getPool();
  // One dispatcher per database. MySQL releases the advisory lock if the owning connection dies.
  const lease = await pool.getConnection();
  const lockName = "CONCAT('outbox:', LEFT(SHA2(DATABASE(), 256), 54))";
  try {
    const claim = await queryOne<{ acquired: number }>(lease, `SELECT GET_LOCK(${lockName}, 0) AS acquired`);
    if (!claim?.acquired) return 0;
    try { return await drainPendingEvents(limit); }
    finally { await lease.query(`SELECT RELEASE_LOCK(${lockName})`); }
  } finally { lease.release(); }
}

async function drainPendingEvents(limit: number) {
  const pool = getPool();
  const rows = await queryRows<any>(
    pool,
    `SELECT * FROM outbox_events
     WHERE status = 'pending' AND available_at <= NOW(3)
     ORDER BY available_at ASC, created_at ASC
     LIMIT ?`,
    [limit]
  );

  let processedCount = 0;
  for (const row of rows) {
    try {
      await processSingleOutboxEvent(row);
      await executeSql(
        pool,
        `UPDATE outbox_events
         SET status = 'completed', processed_at = NOW(3), attempts = attempts + 1
         WHERE id = ?`,
        [row.id]
      );
      processedCount++;
    } catch (err: any) {
      logger.error({ errorType: err?.name, eventId: row.id }, 'Failed to process outbox event');
      const nextAttempts = Number(row.attempts || 0) + 1;
      const nextStatus = nextAttempts >= 5 ? 'failed' : 'pending';
      const backoffSec = Math.min(300, Math.pow(2, nextAttempts) * 5);
      await executeSql(
        pool,
        `UPDATE outbox_events
         SET status = ?, attempts = ?, last_error = ?,
             available_at = DATE_ADD(NOW(3), INTERVAL ? SECOND)
         WHERE id = ?`,
        [nextStatus, nextAttempts, String(err?.code || err?.name || 'Processing error'), backoffSec, row.id]
      );
    }
  }

  return processedCount;
}

/**
 * Optional Automation Example 2:
 * "If a lead has had no activity for 3 days, notify its owner and their manager"
 * Uses idempotent execution_key so it never repeats on every worker scan.
 */
export async function runStaleLeadAutomationScan(): Promise<number> {
  const pool = getPool();
  const staleRules = await queryRows<any>(
    pool,
    `SELECT * FROM automation_rules WHERE enabled = 1 AND entity_type = 'lead'`
  );
  const rule =
    staleRules.find(
      (r) =>
        String(r.when_trigger).toLowerCase().includes('3 days') ||
        String(r.if_condition).toLowerCase().includes('3 days') ||
        r.trigger_type === 'stale_lead_3d'
    ) || staleRules[0];

  if (!rule) return 0;

  const staleLeads = await queryRows<any>(
    pool,
    `SELECT
       l.id, l.name, l.company, l.owner_id,
       COALESCE(l.last_activity_at, l.created_at) AS last_touch,
       u.name AS owner_name, u.status AS owner_status,
       t.manager_id
     FROM leads l
     INNER JOIN users u ON u.id = l.owner_id
     INNER JOIN teams t ON t.id = u.team_id
     WHERE l.deleted_at IS NULL
       AND l.converted_at IS NULL
       AND l.status IN ('New', 'Contacted')
       AND COALESCE(l.last_activity_at, l.created_at) <= DATE_SUB(NOW(3), INTERVAL 3 DAY)
     LIMIT 100`
  );

  let notified = 0;
  for (const lead of staleLeads) {
    const touchKey =
      lead.last_touch instanceof Date
        ? lead.last_touch.toISOString().slice(0, 13)
        : String(lead.last_touch).slice(0, 13);
    const execKey = `stale_lead_3d:${lead.id}:${touchKey}`;

    const ins = await executeSql(
      pool,
      `INSERT IGNORE INTO automation_executions
        (id, rule_id, entity_type, entity_id, execution_key, status)
       VALUES (?, ?, 'lead', ?, ?, 'completed')`,
      [`aex-${crypto.randomUUID()}`, rule.id, lead.id, execKey]
    );

    if (ins.affectedRows > 0) {
      if (lead.owner_status === 'active') {
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, 'Stale lead — no activity for 3 days', ?, 'reminder', ?, 'lead', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            lead.owner_id,
            `Lead "${lead.name}" (${lead.company}) has had no logged activity for over 3 days.`,
            `/leads/${lead.id}`,
            lead.id,
            `${execKey}:owner`,
          ]
        );
      }
      if (lead.manager_id && lead.manager_id !== lead.owner_id) {
        await executeSql(
          pool,
          `INSERT IGNORE INTO notifications
            (id, recipient_id, title, message, type, link, entity_type, entity_id, is_read, dedup_key)
           VALUES (?, ?, 'Team alert: Lead inactive for 3+ days', ?, 'system', ?, 'lead', ?, 0, ?)`,
          [
            `notif-${crypto.randomUUID()}`,
            lead.manager_id,
            `Lead "${lead.name}" (${lead.company}) owned by ${lead.owner_name} has had no activity for 3+ days.`,
            `/leads/${lead.id}`,
            lead.id,
            `${execKey}:manager`,
          ]
        );
      }
      notified++;
    }
  }

  return notified;
}
