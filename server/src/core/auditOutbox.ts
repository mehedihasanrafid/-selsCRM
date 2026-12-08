import crypto from 'node:crypto';
import { DbExecutor, executeSql, queryOne } from './database';

export interface AuditLogInput {
  actorId?: string | null;
  actorName: string;
  entityType: string;
  entityId: string;
  entityTitle?: string | null;
  action:
    | 'create'
    | 'update'
    | 'delete'
    | 'restore'
    | 'purge'
    | 'reassign'
    | 'stage_change'
    | 'convert'
    | 'merge'
    | 'reopen'
    | 'deactivate'
    | 'config_change';
  fieldChanged?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  changes?: Record<string, { old: any; new: any }> | null;
  requestId?: string | null;
}

export async function writeAuditLog(executor: DbExecutor, input: AuditLogInput): Promise<string> {
  const id = `audit-${crypto.randomUUID()}`;
  await executeSql(
    executor,
    `INSERT INTO audit_logs
      (id, timestamp, actor_id, actor_name, entity_type, entity_id, entity_title, action, field_changed, old_value, new_value, changes_json, request_id)
     VALUES (?, NOW(3), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.actorId ?? null,
      input.actorName,
      input.entityType,
      input.entityId,
      input.entityTitle ?? null,
      input.action,
      input.fieldChanged ?? null,
      input.oldValue ?? null,
      input.newValue ?? null,
      input.changes ? JSON.stringify(input.changes) : null,
      input.requestId ?? null,
    ]
  );
  return id;
}

export type OutboxEventType =
  | 'TASK_REMINDER_SCHEDULE'
  | 'TASK_ASSIGNED'
  | 'LEAD_ASSIGNED'
  | 'DEAL_ASSIGNED'
  | 'DEAL_STAGE_ALERT'
  | 'ACTIVITY_MENTIONS'
  | 'IMPORT_JOB_QUEUED'
  | 'EXPORT_JOB_QUEUED'
  | 'AUTOMATION_TRIGGER';

export async function enqueueOutboxEvent(
  executor: DbExecutor,
  eventType: OutboxEventType,
  payload: Record<string, any>,
  availableAt: Date = new Date()
): Promise<string> {
  const id = `outbox-${crypto.randomUUID()}`;
  await executeSql(
    executor,
    `INSERT INTO outbox_events (id, event_type, payload_json, status, available_at)
     VALUES (?, ?, ?, 'pending', ?)`,
    [id, eventType, JSON.stringify(payload), availableAt]
  );
  return id;
}

export async function checkIdempotency(
  executor: DbExecutor,
  params: {
    actorId: string;
    operation: string;
    idempotencyKey?: string | null;
    requestPayload: unknown;
  }
): Promise<{ hit: boolean; status?: number; body?: any; requestHash: string }> {
  const requestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(params.requestPayload ?? {}))
    .digest('hex');

  if (!params.idempotencyKey) {
    return { hit: false, requestHash };
  }

  const row = await queryOne<any>(
    executor,
    `SELECT request_hash, response_status, response_body_json
     FROM idempotency_keys
     WHERE actor_id = ? AND operation = ? AND idempotency_key = ?
     LIMIT 1`,
    [params.actorId, params.operation, params.idempotencyKey]
  );

  if (!row) {
    return { hit: false, requestHash };
  }

  if (row.request_hash !== requestHash) {
    const { AppError } = await import('./errors');
    throw new AppError({
      statusCode: 409,
      code: 'IDEMPOTENCY_CONFLICT',
      message: 'Idempotency-Key was already used with a different request payload.',
    });
  }

  const parsed =
    typeof row.response_body_json === 'string'
      ? JSON.parse(row.response_body_json)
      : row.response_body_json;

  return {
    hit: true,
    status: Number(row.response_status),
    body: parsed,
    requestHash,
  };
}

export async function saveIdempotency(
  executor: DbExecutor,
  params: {
    actorId: string;
    operation: string;
    idempotencyKey?: string | null;
    requestHash: string;
    responseStatus: number;
    responseBody: any;
  }
): Promise<void> {
  if (!params.idempotencyKey) return;
  await executeSql(
    executor,
    `INSERT IGNORE INTO idempotency_keys
      (id, actor_id, operation, idempotency_key, request_hash, response_status, response_body_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      `idem-${crypto.randomUUID()}`,
      params.actorId,
      params.operation,
      params.idempotencyKey,
      params.requestHash,
      params.responseStatus,
      JSON.stringify(params.responseBody),
    ]
  );
}
