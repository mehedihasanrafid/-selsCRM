import { optionalMoney } from '../../utils/datesAndMoney';
import crypto from 'node:crypto';
import { Router } from 'express';
import { PoolConnection } from 'mysql2/promise';
import { getPool, executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendList, sendSuccess } from '../../core/errors';
import { enqueueOutboxEvent, writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, requireRoles } from '../../middleware/authMiddleware';
import {
  ActorContext,
  assertCanAccessOwner,
  assertCanAssignOwner,
  assertRole,
  buildOwnerScopeSql,
} from '../../policies/scopePolicy';
import {
  decimalToPresentationNumber,
  isValidDateKey,
  normalizeDecimalString,
  sumDecimalStrings,
} from '../../utils/datesAndMoney';
import {
  listCustomFieldDefinitions,
  syncCustomFieldValueRows,
  validateCustomFieldValues,
} from '../custom-fields/customFieldsService';
import { ALLOWED_LOSS_OR_UNQUALIFY_REASONS } from '../leads/leadsRoutes';

export const pipelinesDealsRouter = Router();

export async function fetchPipelinesWithStages(executor = getPool()) {
  const pipes = await queryRows<any>(
    executor,
    `SELECT id, name, is_default, is_archived, version
     FROM pipelines
     WHERE is_archived = 0
     ORDER BY is_default DESC, created_at ASC, id ASC`
  );
  const stages = await queryRows<any>(
    executor,
    `SELECT id, pipeline_id, name, color, stage_order, probability, is_won, is_lost
     FROM pipeline_stages
     ORDER BY pipeline_id ASC, stage_order ASC`
  );

  return pipes.map((p) => ({
    id: p.id,
    name: p.name,
    isDefault: Boolean(p.is_default),
    version: Number(p.version ?? 1),
    stages: stages
      .filter((s) => s.pipeline_id === p.id)
      .map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color || '#6558DC',
        order: Number(s.stage_order),
        probability: Number(s.probability ?? 25),
        isWon: Boolean(s.is_won),
        isLost: Boolean(s.is_lost),
      })),
  }));
}

export function mapDealRowToDto(row: any, historyRows: any[] = []) {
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
  const valDec = optionalMoney(row.value);
  const expectedCloseStr =
    row.expected_close instanceof Date
      ? row.expected_close.toISOString().slice(0, 10)
      : row.expected_close ? String(row.expected_close).slice(0, 10) : null;

  return {
    id: row.id,
    title: row.title,
    pipelineId: row.pipeline_id,
    stageId: row.stage_id,
    companyId: row.company_id || '',
    companyName: row.company_name || '',
    contactId: row.contact_id || '',
    contactName: row.contact_name || '',
    value: valDec === null ? null : decimalToPresentationNumber(valDec),
    valueDecimal: valDec,
    currency: 'BDT',
    probability: Number(row.probability ?? 25),
    priority: row.priority || 'high',
    healthStatus: row.health_status || 'on_track',
    expectedClose: expectedCloseStr,
    ownerId: row.owner_id,
    ownerName: row.owner_name || 'Assigned Rep',
    created: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    lossReason: row.loss_reason || undefined,
    closedAt: row.closed_at
      ? row.closed_at instanceof Date
        ? row.closed_at.toISOString()
        : String(row.closed_at)
      : undefined,
    tags,
    notes: row.notes || undefined,
    customFields,
    stageHistory: historyRows.map((h) => ({
      id: h.id,
      fromStageId: h.from_stage_id || undefined,
      fromStageName: h.from_stage_name || undefined,
      stageId: h.to_stage_id,
      stageName: h.to_stage_name,
      changedAt: h.changed_at instanceof Date ? h.changed_at.toISOString() : String(h.changed_at),
      changedBy: h.changed_by_name,
      changedById: h.changed_by_id,
      reason: h.reason || undefined,
      isReopen: Boolean(h.is_reopen),
    })),
    version: Number(row.version ?? 1),
  };
}

// ============================================================================
// PIPELINES ENDPOINTS
// ============================================================================

pipelinesDealsRouter.get('/pipelines', requireAuth, async (_req, res, next) => {
  try {
    const pipelines = await fetchPipelinesWithStages(getPool());
    return sendSuccess(res, pipelines);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.post('/pipelines', requireAuth, requireRoles('admin'), async (req, res, next) => {
  try {
    const actor = req.actor!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const isDefault = Boolean(req.body?.isDefault);
    const rawStages: any[] = Array.isArray(req.body?.stages)
      ? req.body.stages
      : [
          { name: 'New', color: '#6558DC', order: 1, probability: 20 },
          { name: 'Contacted', color: '#3B82F6', order: 2, probability: 40 },
          { name: 'Proposal Sent', color: '#0EA5E9', order: 3, probability: 65 },
          { name: 'Negotiation', color: '#14B8A6', order: 4, probability: 85 },
          { name: 'Won', color: '#28A76A', order: 5, probability: 100, isWon: true },
          { name: 'Lost', color: '#DB5867', order: 6, probability: 0, isLost: true },
        ];

    if (!name) {
      throw AppError.validation('Pipeline name is required.', { name: 'Enter a pipeline name.' });
    }
    if (rawStages.length < 2) {
      throw AppError.validation('A pipeline must have at least 2 stages.');
    }

    const orders = new Set<number>();
    for (const [idx, st] of rawStages.entries()) {
      if (!st.name || !String(st.name).trim()) {
        throw AppError.validation(`Stage #${idx + 1} must have a name.`);
      }
      if (st.isWon && st.isLost) {
        throw AppError.validation(`Stage "${st.name}" cannot be both Won and Lost.`);
      }
      const ord = st.order !== undefined ? Number(st.order) : idx + 1;
      if (orders.has(ord)) {
        throw AppError.validation(`Duplicate stage order ${ord} in pipeline stages.`);
      }
      orders.add(ord);
    }

    const createdPipeId = await withTransaction(async (conn) => {
      const dup = await queryOne<any>(conn, `SELECT id FROM pipelines WHERE name = ? LIMIT 1`, [
        name,
      ]);
      if (dup) {
        throw AppError.validation('A pipeline with this name already exists.', {
          name: 'Pipeline name must be unique.',
        });
      }

      if (isDefault) {
        await executeSql(conn, `UPDATE pipelines SET is_default = 0`);
      }

      const pipeId = `pipe-${crypto.randomUUID()}`;
      await executeSql(
        conn,
        `INSERT INTO pipelines (id, name, is_default, is_archived, version) VALUES (?, ?, ?, 0, 1)`,
        [pipeId, name, isDefault ? 1 : 0]
      );

      for (const [idx, st] of rawStages.entries()) {
        const stId = typeof st.id === 'string' && st.id.trim() ? st.id.trim() : `stg-${crypto.randomUUID()}`;
        const ord = st.order !== undefined ? Number(st.order) : idx + 1;
        const prob =
          st.probability !== undefined
            ? Math.max(0, Math.min(100, Math.round(Number(st.probability))))
            : st.isWon
            ? 100
            : st.isLost
            ? 0
            : 25;

        await executeSql(
          conn,
          `INSERT INTO pipeline_stages
            (id, pipeline_id, name, color, stage_order, probability, is_won, is_lost)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            stId,
            pipeId,
            String(st.name).trim(),
            st.color || '#6558DC',
            ord,
            prob,
            st.isWon ? 1 : 0,
            st.isLost ? 1 : 0,
          ]
        );
      }

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Pipeline',
        entityId: pipeId,
        entityTitle: name,
        action: 'create',
        newValue: `${name} (${rawStages.length} stages)`,
        requestId: req.requestId,
      });

      return pipeId;
    });

    const allPipes = await fetchPipelinesWithStages(getPool());
    const created = allPipes.find((p) => p.id === createdPipeId);
    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.put(
  '/pipelines/:id/stages',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const pipelineId = String(req.params.id);
      const stages: any[] = Array.isArray(req.body?.stages) ? req.body.stages : [];
      const migrateToStageId =
        typeof req.body?.migrateToStageId === 'string' ? req.body.migrateToStageId.trim() : null;

      if (stages.length < 2) {
        throw AppError.validation('A pipeline must contain at least 2 stages.');
      }

      const orders = new Set<number>();
      for (const [idx, s] of stages.entries()) {
        if (!s.name || !String(s.name).trim()) {
          throw AppError.validation(`Stage #${idx + 1} is missing a name.`);
        }
        if (s.isWon && s.isLost) {
          throw AppError.validation(`Stage "${s.name}" cannot be both Won and Lost.`);
        }
        const ord = s.order !== undefined ? Number(s.order) : idx + 1;
        if (orders.has(ord)) {
          throw AppError.validation(`Duplicate stage order ${ord}.`);
        }
        orders.add(ord);
      }

      await withTransaction(async (conn) => {
        const pipe = await queryOne<any>(
          conn,
          `SELECT * FROM pipelines WHERE id = ? FOR UPDATE`,
          [pipelineId]
        );
        if (!pipe) throw AppError.notFound('Pipeline not found.');

        const existingStages = await queryRows<any>(
          conn,
          `SELECT id, name FROM pipeline_stages WHERE pipeline_id = ?`,
          [pipelineId]
        );
        const incomingIds = new Set(stages.map((s) => s.id).filter(Boolean));
        const removedStages = existingStages.filter((es) => !incomingIds.has(es.id));

        for (const rem of removedStages) {
          const dealCountRow = await queryOne<{ cnt: number }>(
            conn,
            `SELECT COUNT(*) AS cnt FROM deals WHERE stage_id = ? AND deleted_at IS NULL`,
            [rem.id]
          );
          const activeCount = Number(dealCountRow?.cnt || 0);
          if (activeCount > 0) {
            if (!migrateToStageId || !incomingIds.has(migrateToStageId)) {
              throw AppError.stageInUse(
                `Cannot delete stage "${rem.name}" because ${activeCount} deal(s) currently use it. Provide a valid migrateToStageId to migrate those deals first.`,
                { stageId: rem.id, stageName: rem.name, activeDealsCount: activeCount }
              );
            }
            await executeSql(
              conn,
              `UPDATE deals SET stage_id = ?, version = version + 1 WHERE stage_id = ?`,
              [migrateToStageId, rem.id]
            );
          }
          await executeSql(conn, `DELETE FROM pipeline_stages WHERE id = ?`, [rem.id]);
        }

        // Temporarily offset stage_order to avoid unique constraint collisions during reordering
        await executeSql(
          conn,
          `UPDATE pipeline_stages SET stage_order = stage_order + 1000 WHERE pipeline_id = ?`,
          [pipelineId]
        );

        for (const [idx, st] of stages.entries()) {
          const stId =
            typeof st.id === 'string' && st.id.trim() ? st.id.trim() : `stg-${crypto.randomUUID()}`;
          const ord = st.order !== undefined ? Number(st.order) : idx + 1;
          const prob =
            st.probability !== undefined
              ? Math.max(0, Math.min(100, Math.round(Number(st.probability))))
              : st.isWon
              ? 100
              : st.isLost
              ? 0
              : 25;

          await executeSql(
            conn,
            `INSERT INTO pipeline_stages
              (id, pipeline_id, name, color, stage_order, probability, is_won, is_lost)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
              name = VALUES(name),
              color = VALUES(color),
              stage_order = VALUES(stage_order),
              probability = VALUES(probability),
              is_won = VALUES(is_won),
              is_lost = VALUES(is_lost)`,
            [
              stId,
              pipelineId,
              String(st.name).trim(),
              st.color || '#6558DC',
              ord,
              prob,
              st.isWon ? 1 : 0,
              st.isLost ? 1 : 0,
            ]
          );
        }

        await executeSql(
          conn,
          `UPDATE pipelines SET version = version + 1 WHERE id = ?`,
          [pipelineId]
        );

        await writeAuditLog(conn, {
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: 'Pipeline',
          entityId: pipelineId,
          entityTitle: pipe.name,
          action: 'config_change',
          fieldChanged: 'stages',
          newValue: `${stages.length} stages configured`,
          requestId: req.requestId,
        });
      });

      const allPipes = await fetchPipelinesWithStages(getPool());
      const updated = allPipes.find((p) => p.id === pipelineId);
      return sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  }
);

pipelinesDealsRouter.delete(
  '/pipelines/:pipelineId/stages/:stageId',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const pipelineId = String(req.params.pipelineId);
      const stageId = String(req.params.stageId);
      const pool = getPool();

      const stage = await queryOne<any>(
        pool,
        `SELECT * FROM pipeline_stages WHERE id = ? AND pipeline_id = ? LIMIT 1`,
        [stageId, pipelineId]
      );
      if (!stage) throw AppError.notFound('Pipeline stage not found.');

      const dealCountRow = await queryOne<{ cnt: number }>(
        pool,
        `SELECT COUNT(*) AS cnt FROM deals WHERE stage_id = ? AND deleted_at IS NULL`,
        [stageId]
      );
      const activeCount = Number(dealCountRow?.cnt || 0);
      if (activeCount > 0) {
        throw AppError.stageInUse(
          `Cannot delete stage "${stage.name}" because ${activeCount} deal(s) currently use it. Provide a valid migrateToStageId to migrate those deals first.`,
          { stageId, stageName: stage.name, activeDealsCount: activeCount }
        );
      }

      await executeSql(pool, `DELETE FROM pipeline_stages WHERE id = ?`, [stageId]);
      return sendSuccess(res, { deleted: true, stageId });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// DEALS ENDPOINTS
// ============================================================================

pipelinesDealsRouter.get('/deals', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize) || 100));
    const offset = (page - 1) * pageSize;

    const pipelineId = typeof req.query.pipelineId === 'string' ? req.query.pipelineId.trim() : '';
    const stageId = typeof req.query.stageId === 'string' ? req.query.stageId.trim() : '';
    const owner = typeof req.query.owner === 'string' ? req.query.owner.trim() : 'All';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const minVal = typeof req.query.minVal === 'string' && req.query.minVal.trim() ? req.query.minVal.trim() : '';
    const maxVal = typeof req.query.maxVal === 'string' && req.query.maxVal.trim() ? req.query.maxVal.trim() : '';
    const closeFrom = typeof req.query.closeFrom === 'string' ? req.query.closeFrom.trim() : '';
    const closeTo = typeof req.query.closeTo === 'string' ? req.query.closeTo.trim() : '';

    const whereClauses: string[] = ['d.deleted_at IS NULL'];
    const params: any[] = [];

    const scope = buildOwnerScopeSql(actor, 'd.owner_id');
    whereClauses.push(scope.sql);
    params.push(...scope.params);

    if (pipelineId && pipelineId !== 'All') {
      whereClauses.push('d.pipeline_id = ?');
      params.push(pipelineId);
    }
    if (stageId && stageId !== 'All') {
      whereClauses.push('d.stage_id = ?');
      params.push(stageId);
    }
    if (owner && owner !== 'All') {
      whereClauses.push('d.owner_id = ?');
      params.push(owner);
    }
    const companyId = typeof req.query.companyId === 'string' ? req.query.companyId.trim() : '';
    if (companyId) {
      whereClauses.push('d.company_id = ?');
      params.push(companyId);
    }
    if (minVal && Number.isFinite(Number(minVal))) {
      whereClauses.push('d.value >= ?');
      params.push(normalizeDecimalString(minVal));
    }
    if (maxVal && Number.isFinite(Number(maxVal))) {
      whereClauses.push('d.value <= ?');
      params.push(normalizeDecimalString(maxVal));
    }
    if (closeFrom && isValidDateKey(closeFrom)) {
      whereClauses.push('d.expected_close >= ?');
      params.push(closeFrom);
    }
    if (closeTo && isValidDateKey(closeTo)) {
      whereClauses.push('d.expected_close <= ?');
      params.push(closeTo);
    }
    if (search) {
      const likeTerm = `%${search}%`;
      whereClauses.push(
        '(d.title LIKE ? OR d.company_name LIKE ? OR d.contact_name LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm);
    }

    const whereSql = whereClauses.join(' AND ');
    const countRow = await queryOne<{ total: number }>(
      pool,
      `SELECT COUNT(*) AS total FROM deals d WHERE ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const rows = await queryRows<any>(
      pool,
      `SELECT d.*, u.name AS owner_name
       FROM deals d
       INNER JOIN users u ON u.id = d.owner_id
       WHERE ${whereSql}
       ORDER BY d.created_at DESC, d.id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    const dealIds = rows.map((r) => r.id);
    let histories: any[] = [];
    if (dealIds.length > 0) {
      const ph = dealIds.map(() => '?').join(', ');
      histories = await queryRows<any>(
        pool,
        `SELECT * FROM deal_stage_history WHERE deal_id IN (${ph}) ORDER BY changed_at ASC, id ASC`,
        dealIds
      );
    }

    // Compute Kanban column stage summaries across the full filtered set
    const summaryRows = await queryRows<any>(
      pool,
      `SELECT d.stage_id, COUNT(*) AS deal_count, COALESCE(SUM(d.value), '0.00') AS total_value_bdt
       FROM deals d
       WHERE ${whereSql}
       GROUP BY d.stage_id`,
      params
    );

    const stageSummaries: Record<string, { count: number; totalValueDecimal: string; totalValue: number }> = {};
    for (const sr of summaryRows) {
      const dec = normalizeDecimalString(sr.total_value_bdt);
      stageSummaries[sr.stage_id] = {
        count: Number(sr.deal_count),
        totalValueDecimal: dec,
        totalValue: decimalToPresentationNumber(dec),
      };
    }

    const data = rows.map((r) =>
      mapDealRowToDto(
        r,
        histories.filter((h) => h.deal_id === r.id)
      )
    );

    return sendList(res, data, {
      page,
      pageSize,
      total,
      extraMeta: { stageSummaries, currency: 'BDT' },
    });
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.post('/deals', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const body = req.body || {};

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const pipelineId = typeof body.pipelineId === 'string' ? body.pipelineId.trim() : '';
    const stageId = typeof body.stageId === 'string' ? body.stageId.trim() : '';
    const companyId = typeof body.companyId === 'string' && body.companyId.trim() ? body.companyId.trim() : null;
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const contactId = typeof body.contactId === 'string' && body.contactId.trim() ? body.contactId.trim() : null;
    const contactName = typeof body.contactName === 'string' ? body.contactName.trim() : '';
    const expectedClose = typeof body.expectedClose === 'string' ? body.expectedClose.trim() : '';
    const ownerId =
      typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : actor.user.id;
    const lossReason = body.lossReason;

    const fieldErrors: Record<string, string> = {};
    if (!title) fieldErrors.title = 'Deal title is required.';
    if (!pipelineId) fieldErrors.pipelineId = 'Pipeline is required.';
    if (!stageId) fieldErrors.stageId = 'Stage is required.';
    if (expectedClose && !isValidDateKey(expectedClose)) {
      fieldErrors.expectedClose = 'Expected close date must be a valid YYYY-MM-DD date.';
    }

    let valDec: string | null = null;
    try {
      valDec = optionalMoney(body.value);
      if (valDec?.startsWith('-')) {
        fieldErrors.value = 'Deal value cannot be negative.';
      }
    } catch {
      fieldErrors.value = 'Enter a valid deal value in BDT.';
    }

    assertCanAssignOwner(actor, ownerId);

    const created = await withTransaction(async (conn) => {
      const stageRow = await queryOne<any>(
        conn,
        `SELECT ps.*, p.name AS pipeline_name
         FROM pipeline_stages ps
         INNER JOIN pipelines p ON p.id = ps.pipeline_id
         WHERE ps.id = ? AND ps.pipeline_id = ? AND p.is_archived = 0
         LIMIT 1`,
        [stageId, pipelineId]
      );
      if (!stageRow) {
        fieldErrors.stageId = 'Selected stage does not belong to the chosen pipeline.';
      } else if (stageRow.is_lost && !ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(lossReason)) {
        fieldErrors.lossReason = 'A valid loss reason is required when creating a Lost deal.';
      }

      if (stageRow?.is_won && valDec === null) fieldErrors.value = 'Enter the booked value for a won deal.';
      const ownerRow = await queryOne<any>(
        conn,
        `SELECT id, name, team_id FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [ownerId]
      );
      if (!ownerRow) fieldErrors.ownerId = 'Choose an active owner.';

      const cfDefs = await listCustomFieldDefinitions(conn, 'deal');
      const cfVal = validateCustomFieldValues(cfDefs, 'deal', body.customFields, false);
      Object.assign(fieldErrors, cfVal.fieldErrors);

      if (Object.keys(fieldErrors).length > 0) {
        throw AppError.validation('Please correct the highlighted deal fields.', fieldErrors);
      }

      let resolvedCompanyId = companyId;
      let resolvedCompanyName = companyName;
      if (resolvedCompanyId) {
        const comp = await queryOne<any>(
          conn,
          `SELECT id, name, owner_id FROM companies WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
          [resolvedCompanyId]
        );
        if (comp) {
          assertCanAccessOwner(actor, comp.owner_id, 'Linked company not found.');
          resolvedCompanyName = comp.name;
        } else {
          resolvedCompanyId = null;
        }
      }

      let resolvedContactId = contactId;
      let resolvedContactName = contactName;
      if (resolvedContactId) {
        const cnt = await queryOne<any>(
          conn,
          `SELECT id, name, owner_id FROM contacts WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
          [resolvedContactId]
        );
        if (cnt) {
          assertCanAccessOwner(actor, cnt.owner_id, 'Linked contact not found.');
          resolvedContactName = cnt.name;
        } else {
          resolvedContactId = null;
        }
      }

      const dealId = `deal-${crypto.randomUUID()}`;
      const isWon = Boolean(stageRow.is_won);
      const isLost = Boolean(stageRow.is_lost);
      const prob =
        body.probability !== undefined
          ? Math.max(0, Math.min(100, Math.round(Number(body.probability))))
          : Number(stageRow.probability ?? 25);
      const priority = ['high', 'medium', 'low'].includes(body.priority) ? body.priority : 'high';
      const healthStatus = ['on_track', 'at_risk', 'stagnant'].includes(body.healthStatus)
        ? body.healthStatus
        : 'on_track';
      const tags = Array.isArray(body.tags) ? body.tags : [];

      await executeSql(
        conn,
        `INSERT INTO deals
          (id, title, pipeline_id, stage_id, company_id, company_name, contact_id, contact_name,
           value, probability, priority, health_status, expected_close, owner_id,
           loss_reason, closed_at, closed_owner_id, closed_team_id, closed_value_bdt,
           tags_json, notes, custom_fields_json, version, created_by_id, updated_by_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          dealId,
          title,
          pipelineId,
          stageId,
          resolvedCompanyId,
          resolvedCompanyName,
          resolvedContactId,
          resolvedContactName,
          valDec,
          prob,
          priority,
          healthStatus,
          expectedClose || null,
          ownerRow.id,
          isLost ? lossReason : null,
          isWon || isLost ? new Date() : null,
          isWon || isLost ? ownerRow.id : null,
          isWon || isLost ? ownerRow.team_id : null,
          isWon || isLost ? valDec : null,
          JSON.stringify(tags),
          typeof body.notes === 'string' ? body.notes : null,
          JSON.stringify(cfVal.normalized),
          actor.user.id,
          actor.user.id,
        ]
      );

      await syncCustomFieldValueRows(conn, 'deal', dealId, cfDefs, cfVal.normalized);

      const histId = `dsh-${crypto.randomUUID()}`;
      await executeSql(
        conn,
        `INSERT INTO deal_stage_history
          (id, deal_id, from_stage_id, from_stage_name, to_stage_id, to_stage_name, changed_by_id, changed_by_name, reason)
         VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?)`,
        [
          histId,
          dealId,
          stageRow.id,
          isLost ? `${stageRow.name} (${lossReason})` : stageRow.name,
          actor.user.id,
          actor.user.name,
          isLost ? lossReason : 'Initial stage',
        ]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Deal',
        entityId: dealId,
        entityTitle: title,
        action: 'create',
        newValue: `${title} (${valDec} BDT @ ${stageRow.name})`,
        requestId: req.requestId,
      });

      if (ownerRow.id !== actor.user.id) {
        await enqueueOutboxEvent(conn, 'DEAL_ASSIGNED', {
          recipientId: ownerRow.id,
          actorId: actor.user.id,
          actorName: actor.user.name,
          dealId,
          dealTitle: title,
          valueDecimal: valDec ?? 'Unvalued',
        });
      }

      const row = await queryOne<any>(
        conn,
        `SELECT d.*, u.name AS owner_name FROM deals d INNER JOIN users u ON u.id = d.owner_id WHERE d.id = ? LIMIT 1`,
        [dealId]
      );
      const histRows = await queryRows<any>(
        conn,
        `SELECT * FROM deal_stage_history WHERE deal_id = ? ORDER BY changed_at ASC`,
        [dealId]
      );
      return mapDealRowToDto(row, histRows);
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.get('/deals/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const row = await queryOne<any>(
      pool,
      `SELECT d.*, u.name AS owner_name
       FROM deals d
       INNER JOIN users u ON u.id = d.owner_id
       WHERE d.id = ? AND d.deleted_at IS NULL
       LIMIT 1`,
      [String(req.params.id)]
    );
    if (!row) throw AppError.notFound('Deal not found.');
    assertCanAccessOwner(actor, row.owner_id, 'Deal not found.');

    const histRows = await queryRows<any>(
      pool,
      `SELECT * FROM deal_stage_history WHERE deal_id = ? ORDER BY changed_at ASC, id ASC`,
      [row.id]
    );
    return sendSuccess(res, mapDealRowToDto(row, histRows));
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.get('/deals/:id/stage-history', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const deal = await queryOne<any>(
      pool,
      `SELECT id, owner_id FROM deals WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
      [String(req.params.id)]
    );
    if (!deal) throw AppError.notFound('Deal not found.');
    assertCanAccessOwner(actor, deal.owner_id, 'Deal not found.');

    const histRows = await queryRows<any>(
      pool,
      `SELECT * FROM deal_stage_history WHERE deal_id = ? ORDER BY changed_at ASC, id ASC`,
      [deal.id]
    );
    return sendSuccess(
      res,
      histRows.map((h) => ({
        id: h.id,
        fromStageId: h.from_stage_id || undefined,
        fromStageName: h.from_stage_name || undefined,
        stageId: h.to_stage_id,
        stageName: h.to_stage_name,
        changedAt: h.changed_at instanceof Date ? h.changed_at.toISOString() : String(h.changed_at),
        changedBy: h.changed_by_name,
        changedById: h.changed_by_id,
        reason: h.reason || undefined,
        isReopen: Boolean(h.is_reopen),
      }))
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Shared Transactional Deal Stage Transition & Mutation Service.
 * Enforces:
 * - Stage belongs to deal's pipeline.
 * - Moving into any Lost stage (`is_lost = 1`) requires a valid `lossReason`.
 * - Reopening or moving out of a closed Won/Lost stage (`currentStage.is_won || currentStage.is_lost`) is forbidden for non-admins (403) and audited when performed by an Admin.
 * - Optimistic concurrency (`version`).
 */
async function transitionOrUpdateDealInTx(
  conn: PoolConnection,
  actor: ActorContext,
  dealId: string,
  updates: {
    title?: string;
    value?: string | number;
    expectedClose?: string;
    priority?: string;
    healthStatus?: string;
    ownerId?: string;
    stageId?: string;
    lossReason?: string;
    reopenReason?: string;
    notes?: string;
    customFields?: Record<string, any>;
    version?: number;
  },
  requestId: string
) {
  const existing = await queryOne<any>(
    conn,
    `SELECT d.*, u.name AS owner_name, u.team_id AS owner_team_id,
            ps.name AS current_stage_name, ps.is_won AS current_is_won, ps.is_lost AS current_is_lost
     FROM deals d
     INNER JOIN users u ON u.id = d.owner_id
     INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
     WHERE d.id = ? AND d.deleted_at IS NULL
     FOR UPDATE`,
    [dealId]
  );
  if (!existing) throw AppError.notFound('Deal not found.');
  assertCanAccessOwner(actor, existing.owner_id, 'Deal not found.');

  if (updates.version === undefined) throw AppError.validation('Include the current deal version.');
  if (Number(updates.version) !== Number(existing.version)) {
    throw AppError.versionConflict(Number(existing.version));
  }

  const nextTitle = updates.title !== undefined ? String(updates.title).trim() : existing.title;
  if (!nextTitle) {
    throw AppError.validation('Deal title cannot be empty.', { title: 'Enter a deal title.' });
  }

  let nextValDec = optionalMoney(existing.value);
  if (updates.value !== undefined) {
    try {
      nextValDec = optionalMoney(updates.value);
      if (nextValDec?.startsWith('-')) {
        throw AppError.validation('Deal value cannot be negative.', {
          value: 'Deal value must be zero or positive.',
        });
      }
    } catch {
      throw AppError.validation('Enter a valid deal value in BDT.', {
        value: 'Invalid monetary value.',
      });
    }
  }

  const nextExpectedClose =
    updates.expectedClose !== undefined
      ? updates.expectedClose
      : existing.expected_close instanceof Date
      ? existing.expected_close.toISOString().slice(0, 10)
      : existing.expected_close ? String(existing.expected_close).slice(0, 10) : null;

  if (nextExpectedClose && !isValidDateKey(nextExpectedClose)) {
    throw AppError.validation('Expected close date must be a valid YYYY-MM-DD date.', {
      expectedClose: 'Invalid expected close date.',
    });
  }

  let nextOwnerId = existing.owner_id;
  let nextOwnerTeamId = existing.owner_team_id;
  if (updates.ownerId !== undefined && updates.ownerId !== existing.owner_id) {
    assertRole(actor, ['admin', 'manager'], 'Sales Executives cannot reassign deals.');
    assertCanAssignOwner(actor, updates.ownerId);
    const ownerRow = await queryOne<any>(
      conn,
      `SELECT id, team_id FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
      [updates.ownerId]
    );
    if (!ownerRow) {
      throw AppError.validation('Choose an active owner.', { ownerId: 'Invalid owner.' });
    }
    nextOwnerId = ownerRow.id;
    nextOwnerTeamId = ownerRow.team_id;
  }

  const targetStageId = updates.stageId !== undefined ? updates.stageId : existing.stage_id;
  const stageChanged = targetStageId !== existing.stage_id;

  let targetStage = {
    id: existing.stage_id,
    name: existing.current_stage_name,
    is_won: existing.current_is_won,
    is_lost: existing.current_is_lost,
    probability: existing.probability,
  };

  if (stageChanged) {
    const foundStage = await queryOne<any>(
      conn,
      `SELECT id, name, probability, is_won, is_lost
       FROM pipeline_stages
       WHERE id = ? AND pipeline_id = ?
       LIMIT 1`,
      [targetStageId, existing.pipeline_id]
    );
    if (!foundStage) {
      throw AppError.validation('Target stage does not belong to this deal’s pipeline.', {
        stageId: 'Invalid stage for this pipeline.',
      });
    }
    targetStage = foundStage;
  }

  const wasClosed = Boolean(existing.current_is_won) || Boolean(existing.current_is_lost);
  const isTargetWon = Boolean(targetStage.is_won);
  if (isTargetWon && nextValDec === null) throw AppError.validation('Enter a final booked value before closing won.', { value: 'Required.' });
  const isTargetLost = Boolean(targetStage.is_lost);
  const isReopeningOrMovingClosed = wasClosed && stageChanged;

  if (isReopeningOrMovingClosed && actor.user.role !== 'admin') {
    throw AppError.forbidden(
      'Won and Lost deals cannot be moved back to an open stage or another stage except by an Administrator.'
    );
  }

  const reopening = isReopeningOrMovingClosed && !isTargetWon && !isTargetLost;
  const reopenReason = typeof updates.reopenReason === 'string' ? updates.reopenReason.trim() : '';
  if (reopening && (!reopenReason || reopenReason.length > 191)) {
    throw AppError.validation('Enter a reason for reopening the deal.', { reopenReason: 'Provide 1–191 characters.' });
  }

  const resolvedLossReason = isTargetLost
    ? updates.lossReason ?? existing.loss_reason
    : null;

  if (isTargetLost && !ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(resolvedLossReason as any)) {
    throw AppError.validation('A valid loss reason is required when marking a deal as Lost.', {
      lossReason: 'Choose Price, Competitor, No Budget, No Response, or Other.',
    });
  }

  let nextClosedAt = existing.closed_at;
  let nextClosedOwnerId = existing.closed_owner_id;
  let nextClosedTeamId = existing.closed_team_id;
  let nextClosedValueBdt = existing.closed_value_bdt;

  if (stageChanged) {
    if (isTargetWon || isTargetLost) {
      nextClosedAt = new Date();
      nextClosedOwnerId = nextOwnerId;
      nextClosedTeamId = nextOwnerTeamId;
      nextClosedValueBdt = nextValDec;
    } else if (wasClosed) {
      // Admin reopened deal to an open stage
      nextClosedAt = null;
      nextClosedOwnerId = null;
      nextClosedTeamId = null;
      nextClosedValueBdt = null;
    }
  }

  const nextProb = stageChanged
    ? Number(targetStage.probability ?? existing.probability)
    : Number(existing.probability);

  const existingCf = existing.custom_fields_json
    ? typeof existing.custom_fields_json === 'string'
      ? JSON.parse(existing.custom_fields_json)
      : existing.custom_fields_json
    : {};
  let mergedCf = existingCf;
  const cfDefs = await listCustomFieldDefinitions(conn, 'deal');
  if (updates.customFields !== undefined) {
    const cfVal = validateCustomFieldValues(
      cfDefs,
      'deal',
      { ...existingCf, ...(updates.customFields || {}) },
      false
    );
    if (Object.keys(cfVal.fieldErrors).length > 0) {
      throw AppError.validation('Invalid custom fields on deal.', cfVal.fieldErrors);
    }
    mergedCf = { ...existingCf, ...cfVal.normalized };
  }

  const updateRes = await executeSql(
    conn,
    `UPDATE deals
     SET title = ?, stage_id = ?, value = ?, probability = ?, expected_close = ?,
         owner_id = ?, loss_reason = ?, closed_at = ?, closed_owner_id = ?,
         closed_team_id = ?, closed_value_bdt = ?, custom_fields_json = ?,
         updated_by_id = ?, version = version + 1
     WHERE id = ? AND version = ?`,
    [
      nextTitle,
      targetStage.id,
      nextValDec,
      nextProb,
      nextExpectedClose || null,
      nextOwnerId,
      resolvedLossReason,
      nextClosedAt,
      nextClosedOwnerId,
      nextClosedTeamId,
      nextClosedValueBdt,
      JSON.stringify(mergedCf),
      actor.user.id,
      dealId,
      Number(existing.version),
    ]
  );

  if (updateRes.affectedRows === 0) {
    throw AppError.versionConflict(Number(existing.version));
  }

  if (updates.customFields !== undefined) {
    await syncCustomFieldValueRows(conn, 'deal', dealId, cfDefs, mergedCf);
  }

  if (stageChanged) {
    const isReopenFlag = reopening ? 1 : 0;
    const toStageDisplay = isTargetLost
      ? `${targetStage.name} (${resolvedLossReason})`
      : targetStage.name;

    await executeSql(
      conn,
      `INSERT INTO deal_stage_history
        (id, deal_id, from_stage_id, from_stage_name, to_stage_id, to_stage_name, changed_by_id, changed_by_name, reason, is_reopen)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `dsh-${crypto.randomUUID()}`,
        dealId,
        existing.stage_id,
        existing.current_stage_name,
        targetStage.id,
        toStageDisplay,
        actor.user.id,
        actor.user.name,
        isTargetLost ? resolvedLossReason : reopening ? reopenReason : null,
        isReopenFlag,
      ]
    );

    await executeSql(
      conn,
      `INSERT INTO activities
        (id, type, title, description, actor_id, actor_name, entity_type, entity_id, entity_title, deal_id, timestamp)
       VALUES (?, 'stage_change', ?, ?, ?, ?, 'deal', ?, ?, ?, NOW(3))`,
      [
        `act-${crypto.randomUUID()}`,
        isReopenFlag
          ? `Deal Reopened: ${nextTitle}`
          : `Deal stage changed to ${toStageDisplay}`,
        `${existing.current_stage_name} → ${toStageDisplay}`,
        actor.user.id,
        actor.user.name,
        dealId,
        nextTitle,
        dealId,
      ]
    );

    await writeAuditLog(conn, {
      actorId: actor.user.id,
      actorName: actor.user.name,
      entityType: 'Deal',
      entityId: dealId,
      entityTitle: nextTitle,
      action: isReopenFlag ? 'reopen' : 'stage_change',
      fieldChanged: 'stage',
      oldValue: existing.current_stage_name,
      newValue: toStageDisplay,
      changes: isReopeningOrMovingClosed ? {
        closedAt: { old: existing.closed_at, new: nextClosedAt },
        closedValueBDT: { old: existing.closed_value_bdt, new: nextClosedValueBdt },
        closedOwnerId: { old: existing.closed_owner_id, new: nextClosedOwnerId },
        closedTeamId: { old: existing.closed_team_id, new: nextClosedTeamId },
        ...(reopening ? { reopenReason: { old: null, new: reopenReason } } : {}),
      } : undefined,
      requestId,
    });

    await enqueueOutboxEvent(conn, 'AUTOMATION_TRIGGER', {
      trigger: 'DEAL_STAGE_CHANGED',
      dealId,
      dealTitle: nextTitle,
      fromStageId: existing.stage_id,
      toStageId: targetStage.id,
      toStageName: targetStage.name,
      ownerId: nextOwnerId,
      actorId: actor.user.id,
      version: Number(existing.version) + 1,
    });

    if (nextOwnerId !== actor.user.id && nextOwnerId === existing.owner_id) {
      await enqueueOutboxEvent(conn, 'DEAL_STAGE_ALERT', {
        recipientId: nextOwnerId,
        actorId: actor.user.id,
        actorName: actor.user.name,
        dealId,
        dealTitle: nextTitle,
        fromStageName: existing.current_stage_name,
        toStageName: toStageDisplay,
        isReopen: Boolean(isReopenFlag),
        reopenReason: reopening ? reopenReason : undefined,
      });
    }
  } else {
    await writeAuditLog(conn, {
      actorId: actor.user.id,
      actorName: actor.user.name,
      entityType: 'Deal',
      entityId: dealId,
      entityTitle: nextTitle,
      action: 'update',
      fieldChanged: updates.value !== undefined ? 'value' : 'details',
      oldValue: String(existing.value),
      newValue: nextValDec,
      requestId,
    });
  }

  if (nextOwnerId !== existing.owner_id && nextOwnerId !== actor.user.id) {
    await enqueueOutboxEvent(conn, 'DEAL_ASSIGNED', {
      recipientId: nextOwnerId,
      actorId: actor.user.id,
      actorName: actor.user.name,
      dealId,
      dealTitle: nextTitle,
      valueDecimal: nextValDec ?? 'Unvalued',
    });
  }

  const refreshed = await queryOne<any>(
    conn,
    `SELECT d.*, u.name AS owner_name FROM deals d INNER JOIN users u ON u.id = d.owner_id WHERE d.id = ? LIMIT 1`,
    [dealId]
  );
  const histRows = await queryRows<any>(
    conn,
    `SELECT * FROM deal_stage_history WHERE deal_id = ? ORDER BY changed_at ASC, id ASC`,
    [dealId]
  );
  return mapDealRowToDto(refreshed, histRows);
}

pipelinesDealsRouter.patch('/deals/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const dealId = String(req.params.id);
    const body = req.body || {};
    const suppliedVersion =
      body.version !== undefined
        ? Number(body.version)
        : req.header('if-match')
        ? Number(req.header('if-match'))
        : undefined;

    const updated = await withTransaction((conn) =>
      transitionOrUpdateDealInTx(
        conn,
        actor,
        dealId,
        { ...body, version: suppliedVersion },
        req.requestId
      )
    );
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.post('/deals/:id/stage', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const dealId = String(req.params.id);
    const stageId = typeof req.body?.stageId === 'string' ? req.body.stageId.trim() : '';
    const lossReason = req.body?.lossReason;
    const suppliedVersion =
      req.body?.version !== undefined
        ? Number(req.body.version)
        : req.header('if-match')
        ? Number(req.header('if-match'))
        : undefined;

    if (!stageId) {
      throw AppError.validation('Target stageId is required.', { stageId: 'Choose a stage.' });
    }

    const updated = await withTransaction((conn) =>
      transitionOrUpdateDealInTx(
        conn,
        actor,
        dealId,
        { stageId, lossReason, reopenReason: req.body?.reopenReason, version: suppliedVersion },
        req.requestId
      )
    );
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.post('/deals/:id/won', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const dealId = String(req.params.id);
    const suppliedVersion =
      req.body?.version !== undefined ? Number(req.body.version) : undefined;

    const updated = await withTransaction(async (conn) => {
      const deal = await queryOne<any>(
        conn,
        `SELECT pipeline_id FROM deals WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
        [dealId]
      );
      if (!deal) throw AppError.notFound('Deal not found.');

      const wonStage = await queryOne<any>(
        conn,
        `SELECT id FROM pipeline_stages WHERE pipeline_id = ? AND is_won = 1 ORDER BY stage_order ASC LIMIT 1`,
        [deal.pipeline_id]
      );
      if (!wonStage) {
        throw AppError.validation('This pipeline does not have a configured Won stage.');
      }

      return transitionOrUpdateDealInTx(
        conn,
        actor,
        dealId,
        { stageId: wonStage.id, value: req.body?.value, version: suppliedVersion },
        req.requestId
      );
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.post('/deals/:id/lost', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const dealId = String(req.params.id);
    const lossReason = req.body?.lossReason ?? req.body?.reason;
    const suppliedVersion =
      req.body?.version !== undefined ? Number(req.body.version) : undefined;

    if (!ALLOWED_LOSS_OR_UNQUALIFY_REASONS.includes(lossReason)) {
      throw AppError.validation('A valid loss reason is required when marking a deal Lost.', {
        lossReason: 'Choose Price, Competitor, No Budget, No Response, or Other.',
      });
    }

    const updated = await withTransaction(async (conn) => {
      const deal = await queryOne<any>(
        conn,
        `SELECT pipeline_id FROM deals WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
        [dealId]
      );
      if (!deal) throw AppError.notFound('Deal not found.');

      const lostStage = await queryOne<any>(
        conn,
        `SELECT id FROM pipeline_stages WHERE pipeline_id = ? AND is_lost = 1 ORDER BY stage_order ASC LIMIT 1`,
        [deal.pipeline_id]
      );
      if (!lostStage) {
        throw AppError.validation('This pipeline does not have a configured Lost stage.');
      }

      return transitionOrUpdateDealInTx(
        conn,
        actor,
        dealId,
        { stageId: lostStage.id, lossReason, version: suppliedVersion },
        req.requestId
      );
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

pipelinesDealsRouter.delete('/deals/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const dealId = String(req.params.id);

    await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT * FROM deals WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
        [dealId]
      );
      if (!existing) throw AppError.notFound('Deal not found.');
      assertCanAccessOwner(actor, existing.owner_id, 'Deal not found.');

      await executeSql(
        conn,
        `UPDATE deals SET deleted_at = NOW(3), deleted_by_id = ?, version = version + 1 WHERE id = ?`,
        [actor.user.id, dealId]
      );

      await executeSql(
        conn,
        `UPDATE task_reminder_deliveries trd
         INNER JOIN tasks t ON t.id = trd.task_id
         SET trd.status = 'cancelled'
         WHERE t.deal_id = ? AND trd.status = 'pending'`,
        [dealId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Deal',
        entityId: dealId,
        entityTitle: `${existing.title} (৳ ${existing.value})`,
        action: 'delete',
        oldValue: 'active',
        newValue: 'soft_deleted',
        requestId: req.requestId,
      });
    });

    return sendSuccess(res, { id: dealId, deleted: true });
  } catch (err) {
    next(err);
  }
});
