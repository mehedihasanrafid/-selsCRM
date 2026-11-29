import { Router } from 'express';
import { getPool, queryOne, queryRows } from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import { requireAuth } from '../../middleware/authMiddleware';
import { buildParentScopeSql, buildOwnerScopeSql } from '../../policies/scopePolicy';
import {
  decimalToPresentationNumber,
  dhakaDateKey,
  dhakaDateRangeToUtcBounds,
  getDhakaPeriodRange,
  isValidMonthKey,
  normalizeDecimalString,
  PeriodPreset,
  sumDecimalStrings,
  weightedDecimalValue,
} from '../../utils/datesAndMoney';
import { mapLeadRowToDto } from '../leads/leadsRoutes';
import { mapActivityRowToDto, mapTaskRowToDto } from '../activities/dailyWorkRoutes';
import { mapDealRowToDto } from '../deals/pipelinesDealsRoutes';
import { mapCompanyRowToDto, mapContactRowToDto } from '../contacts/contactsCompaniesRoutes';

export const dashboardReportsSearchRouter = Router();

const CHART_COLORS = [
  '#6558DC',
  '#3B82F6',
  '#14B8A6',
  '#28A76A',
  '#E3A02B',
  '#DB5867',
  '#818CF8',
  '#94A3B8',
];

function computeGrowth(current: number, previous: number) {
  if (!previous) {
    return { label: current > 0 ? 'New' : '0%', direction: current > 0 ? 1 : 0 };
  }
  const diff = ((current - previous) / previous) * 100;
  return {
    label: `${diff > 0 ? '+' : ''}${Math.round(diff)}%`,
    direction: Math.sign(diff),
  };
}

// ============================================================================
// DASHBOARD ENDPOINT (GET /api/v1/dashboard)
// ============================================================================

dashboardReportsSearchRouter.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const now = new Date();
    const period = (['month', 'lastMonth', 'quarter', 'custom'].includes(String(req.query.period))
      ? req.query.period
      : 'month') as PeriodPreset;
    const customStart = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const customEnd = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const range = getDhakaPeriodRange(period, now, customStart, customEnd);
    const todayKey = dhakaDateKey(now);
    const selectedMonth = range.startKey.slice(0, 7);

    const leadScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dealScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const taskOwner = buildOwnerScopeSql(actor, 't.assignee_id');
    const taskParent = buildParentScopeSql(actor,'t');
    const taskScope = {sql:`(${taskOwner.sql}) AND ${taskParent.sql}`,params:[...taskOwner.params,...taskParent.params]};
    const userScope = buildOwnerScopeSql(actor, 'u.id');

    // 1. New leads in selected period vs previous period (includes created leads regardless of later conversion, excluding soft-deleted)
    const leadCounts = await queryOne<any>(
      pool,
      `SELECT
         SUM(CASE WHEN l.created_at >= ? AND l.created_at < ? THEN 1 ELSE 0 END) AS current_leads,
         SUM(CASE WHEN l.created_at >= ? AND l.created_at < ? THEN 1 ELSE 0 END) AS previous_leads
       FROM leads l
       WHERE l.deleted_at IS NULL AND ${leadScope.sql}`,
      [
        range.startUtc,
        range.endExclusiveUtc,
        range.previousStartUtc,
        range.previousEndExclusiveUtc,
        ...leadScope.params,
      ]
    );
    const newLeadsCount = Number(leadCounts?.current_leads || 0);
    const prevLeadsCount = Number(leadCounts?.previous_leads || 0);

    // 2. Current open deals snapshot & period won deals (by actual closed_at!)
    const openDealsRow = await queryOne<any>(
      pool,
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(d.value), '0.00') AS total_val
       FROM deals d
       INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
       WHERE d.deleted_at IS NULL AND ps.is_won = 0 AND ps.is_lost = 0 AND ${dealScope.sql}`,
      dealScope.params
    );
    const openDealsCount = Number(openDealsRow?.cnt || 0);
    const openValueDecimal = normalizeDecimalString(openDealsRow?.total_val || '0.00');

    const wonDealsRow = await queryOne<any>(
      pool,
      `SELECT
         SUM(CASE WHEN d.closed_at >= ? AND d.closed_at < ? THEN 1 ELSE 0 END) AS current_wins,
         COALESCE(SUM(CASE WHEN d.closed_at >= ? AND d.closed_at < ? THEN COALESCE(d.closed_value_bdt, d.value) ELSE 0 END), '0.00') AS current_won_val,
         SUM(CASE WHEN d.closed_at >= ? AND d.closed_at < ? THEN 1 ELSE 0 END) AS previous_wins
       FROM deals d
       INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
       WHERE d.deleted_at IS NULL AND ps.is_won = 1 AND ${dealScope.sql}`,
      [
        range.startUtc,
        range.endExclusiveUtc,
        range.startUtc,
        range.endExclusiveUtc,
        range.previousStartUtc,
        range.previousEndExclusiveUtc,
        ...dealScope.params,
      ]
    );
    const wonCount = Number(wonDealsRow?.current_wins || 0);
    const prevWinsCount = Number(wonDealsRow?.previous_wins || 0);
    const wonValueDecimal = normalizeDecimalString(wonDealsRow?.current_won_val || '0.00');

    // 3. Overdue tasks current snapshot & Today's tasks
    const overdueRow = await queryOne<{ cnt: number }>(
      pool,
      `SELECT COUNT(*) AS cnt
       FROM tasks t
       WHERE t.status != 'completed' AND t.due_at < NOW(3) AND ${taskScope.sql}`,
      taskScope.params
    );
    const overdueTasksCount = Number(overdueRow?.cnt || 0);

    const todayTaskRows = await queryRows<any>(
      pool,
      `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       INNER JOIN users u ON u.id = t.assignee_id
       WHERE t.due_date = ? AND ${taskScope.sql}
       ORDER BY t.due_time ASC, t.id ASC
       LIMIT 10`,
      [todayKey, ...taskScope.params]
    );

    // 4. Pipeline Funnel stages (count and value for configured open stages)
    const requestedPipeId =
      typeof req.query.pipelineId === 'string' && req.query.pipelineId.trim()
        ? req.query.pipelineId.trim()
        : null;
    const activePipe = requestedPipeId
      ? await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE id = ? AND is_archived = 0 LIMIT 1`,
          [requestedPipeId]
        )
      : await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE is_archived = 0 ORDER BY is_default DESC, created_at ASC LIMIT 1`
        );

    const openStageRows = await queryRows<any>(
      pool,
      `SELECT
         ps.id AS stage_id,
         ps.name AS stage_name,
         ps.color,
         ps.stage_order,
         COUNT(d.id) AS deal_count,
         COALESCE(SUM(d.value), '0.00') AS stage_val
       FROM pipeline_stages ps
       LEFT JOIN deals d
         ON d.stage_id = ps.id
        AND d.deleted_at IS NULL
        AND (${dealScope.sql})
       WHERE ps.pipeline_id = ? AND ps.is_won = 0 AND ps.is_lost = 0
       GROUP BY ps.id, ps.name, ps.color, ps.stage_order
       ORDER BY ps.stage_order ASC`,
      [...dealScope.params, activePipe?.id || 'pipe-1']
    );

    const funnelStages = openStageRows.map((sr, idx) => {
      const dec = normalizeDecimalString(sr.stage_val);
      return {
        stageId: sr.stage_id,
        name: sr.stage_name,
        count: Number(sr.deal_count),
        value: decimalToPresentationNumber(dec),
        valueDecimal: dec,
        color: sr.color || CHART_COLORS[idx % CHART_COLORS.length],
      };
    });

    // 5. Lead Sources distribution in selected period
    const sourceRows = await queryRows<any>(
      pool,
      `SELECT l.source, COUNT(*) AS cnt
       FROM leads l
       WHERE l.deleted_at IS NULL
         AND l.created_at >= ? AND l.created_at < ?
         AND ${leadScope.sql}
       GROUP BY l.source
       ORDER BY cnt DESC`,
      [range.startUtc, range.endExclusiveUtc, ...leadScope.params]
    );

    const sourceSegments = sourceRows.map((sr, idx) => {
      const cnt = Number(sr.cnt);
      return {
        label: sr.source,
        count: cnt,
        percent: newLeadsCount > 0 ? Math.round((cnt / newLeadsCount) * 1000) / 10 : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      };
    });

    // 6. Monthly Sales Targets & Team Performance
    const targetRow = await queryOne<any>(
      pool,
      `SELECT COALESCE(SUM(mt.target_amount_bdt), '0.00') AS target_total
       FROM users u
       LEFT JOIN monthly_sales_targets mt ON mt.user_id = u.id AND mt.target_month = ?
       WHERE u.status = 'active' AND u.role != 'admin' AND ${userScope.sql}`,
      [selectedMonth, ...userScope.params]
    );
    const targetTotalDecimal = normalizeDecimalString(targetRow?.target_total || '0.00');
    const targetTotal = decimalToPresentationNumber(targetTotalDecimal);
    const wonValueNum = decimalToPresentationNumber(wonValueDecimal);
    const targetPercent =
      targetTotal > 0 ? Math.round((wonValueNum / targetTotal) * 100) : null;

    const teamPerfRows = await queryRows<any>(
      pool,
      `SELECT
         t.id AS team_id,
         t.name AS team_name,
         COUNT(DISTINCT CASE WHEN u.status = 'active' AND u.role != 'admin' THEN u.id END) AS members_count,
         COALESCE((
           SELECT SUM(mt.target_amount_bdt)
           FROM monthly_sales_targets mt
           INNER JOIN users tu ON tu.id = mt.user_id
           WHERE tu.team_id = t.id AND tu.status = 'active' AND tu.role != 'admin'
             AND mt.target_month = ? AND ${buildOwnerScopeSql(actor, 'tu.id').sql}
         ), '0.00') AS team_target_bdt,
         (
           SELECT COUNT(*)
           FROM leads l
           INNER JOIN users lu ON lu.id = l.owner_id
           WHERE l.deleted_at IS NULL AND lu.team_id = t.id
             AND l.created_at >= ? AND l.created_at < ?
             AND ${buildOwnerScopeSql(actor, 'l.owner_id').sql}
         ) AS new_leads_cnt,
         (
           SELECT COUNT(*)
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           INNER JOIN users du ON du.id = COALESCE(d.closed_owner_id, d.owner_id)
           WHERE d.deleted_at IS NULL AND ps.is_won = 1 AND COALESCE(d.closed_team_id, du.team_id) = t.id
             AND d.closed_at >= ? AND d.closed_at < ?
             AND ${buildOwnerScopeSql(actor, 'd.owner_id').sql}
         ) AS wins_cnt,
         COALESCE((
           SELECT SUM(COALESCE(d.closed_value_bdt, d.value))
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           INNER JOIN users du ON du.id = COALESCE(d.closed_owner_id, d.owner_id)
           WHERE d.deleted_at IS NULL AND ps.is_won = 1 AND COALESCE(d.closed_team_id, du.team_id) = t.id
             AND d.closed_at >= ? AND d.closed_at < ?
             AND ${buildOwnerScopeSql(actor, 'd.owner_id').sql}
         ), '0.00') AS wins_val_bdt
       FROM teams t
       INNER JOIN users u ON u.team_id = t.id
       WHERE ${userScope.sql}
       GROUP BY t.id, t.name
       HAVING members_count > 0
       ORDER BY t.name ASC`,
      [
        selectedMonth,
        ...userScope.params,
        range.startUtc,
        range.endExclusiveUtc,
        ...leadScope.params,
        range.startUtc,
        range.endExclusiveUtc,
        ...dealScope.params,
        range.startUtc,
        range.endExclusiveUtc,
        ...dealScope.params,
        ...userScope.params,
      ]
    );

    const teamRows = teamPerfRows.map((tr, idx) => {
      const valDec = normalizeDecimalString(tr.wins_val_bdt);
      const tgtDec = normalizeDecimalString(tr.team_target_bdt);
      return {
        id: tr.team_id,
        name: tr.team_name,
        members: Number(tr.members_count),
        newLeads: Number(tr.new_leads_cnt),
        wins: Number(tr.wins_cnt),
        value: decimalToPresentationNumber(valDec),
        valueDecimal: valDec,
        target: decimalToPresentationNumber(tgtDec),
        targetDecimal: tgtDec,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      };
    });

    // 7. Recent Leads & Recent Activities
    const recentLeadRows = await queryRows<any>(
      pool,
      `SELECT l.*, u.name AS owner_name
       FROM leads l
       INNER JOIN users u ON u.id = l.owner_id
       WHERE l.deleted_at IS NULL AND l.created_at >= ? AND l.created_at < ? AND ${leadScope.sql}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT 5`,
      [range.startUtc, range.endExclusiveUtc, ...leadScope.params]
    );

    const lActScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dActScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const cActScope = buildOwnerScopeSql(actor, 'c.owner_id');
    const compActScope = buildOwnerScopeSql(actor, 'comp.owner_id');

    const recentActivityRows = await queryRows<any>(
      pool,
      `SELECT a.*
       FROM activities a
       LEFT JOIN leads l ON l.id = a.lead_id
       LEFT JOIN deals d ON d.id = a.deal_id
       LEFT JOIN contacts c ON c.id = a.contact_id
       LEFT JOIN companies comp ON comp.id = a.company_id
       WHERE a.timestamp >= ? AND a.timestamp < ?
         AND (
           (a.lead_id IS NOT NULL AND l.deleted_at IS NULL AND ${lActScope.sql})
           OR (a.deal_id IS NOT NULL AND d.deleted_at IS NULL AND ${dActScope.sql})
           OR (a.contact_id IS NOT NULL AND c.deleted_at IS NULL AND ${cActScope.sql})
           OR (a.company_id IS NOT NULL AND comp.deleted_at IS NULL AND ${compActScope.sql})
         )
       ORDER BY a.timestamp DESC, a.id DESC
       LIMIT 5`,
      [
        range.startUtc,
        range.endExclusiveUtc,
        ...lActScope.params,
        ...dActScope.params,
        ...cActScope.params,
        ...compActScope.params,
      ]
    );

    return sendSuccess(res, {
      period,
      range: {
        start: range.startKey,
        end: range.endKey,
        previousStart: range.previousStartKey,
        previousEnd: range.previousEndKey,
      },
      snapshotMeta: {
        serverNow: now.toISOString(),
        timezone: 'Asia/Dhaka',
        currency: 'BDT',
        openDealsIsCurrentSnapshot: true,
        overdueTasksIsCurrentSnapshot: true,
      },
      newLeads: newLeadsCount,
      previousLeads: prevLeadsCount,
      leadGrowth: computeGrowth(newLeadsCount, prevLeadsCount),
      openDeals: openDealsCount,
      openValue: decimalToPresentationNumber(openValueDecimal),
      openValueDecimal,
      wonCount,
      wonValue: wonValueNum,
      wonValueDecimal,
      wonGrowth: computeGrowth(wonCount, prevWinsCount),
      overdueTasks: overdueTasksCount,
      todayTasks: todayTaskRows.map((r) => mapTaskRowToDto(r, now)),
      targetTotal,
      targetTotalDecimal,
      currentMonthRevenue: wonValueNum,
      currentMonthRevenueDecimal: wonValueDecimal,
      targetPercent,
      targetAvailable: period === 'month' || period === 'lastMonth',
      pipeline: { id: activePipe?.id || 'pipe-1', name: activePipe?.name || 'Software Projects' },
      pipelineId: activePipe?.id || 'pipe-1',
      pipelineName: activePipe?.name || 'Software Projects',
      funnelStages,
      sourceSegments,
      leadSourceBreakdown: sourceSegments,
      teamRows,
      recentLeads: recentLeadRows.map(mapLeadRowToDto),
      recentActivities: recentActivityRows.map(mapActivityRowToDto),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 7 ANALYTICAL REPORTS (GET /api/v1/reports and GET /api/v1/reports/:reportType)
// ============================================================================

dashboardReportsSearchRouter.get('/reports', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const leadScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dealScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const userScope = buildOwnerScopeSql(actor, 'u.id');

    const requestedPipeId =
      typeof req.query.pipelineId === 'string' && req.query.pipelineId.trim()
        ? req.query.pipelineId.trim()
        : null;
    const activePipe = requestedPipeId
      ? await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE id = ? AND is_archived = 0 LIMIT 1`,
          [requestedPipeId]
        )
      : await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE is_archived = 0 ORDER BY is_default DESC, created_at ASC LIMIT 1`
        );
    const pipeId = activePipe?.id || 'pipe-1';

    // 1. salesPipelineReport
    const stageRows = await queryRows<any>(
      pool,
      `SELECT
         ps.id AS stage_id,
         ps.name AS stage_name,
         ps.color,
         ps.stage_order,
         ps.is_won,
         ps.is_lost,
         COUNT(d.id) AS deal_count,
         COALESCE(SUM(d.value), '0.00') AS stage_val
       FROM pipeline_stages ps
       LEFT JOIN deals d
         ON d.stage_id = ps.id
        AND d.deleted_at IS NULL
        AND (${dealScope.sql})
       WHERE ps.pipeline_id = ?
       GROUP BY ps.id, ps.name, ps.color, ps.stage_order, ps.is_won, ps.is_lost
       ORDER BY ps.stage_order ASC`,
      [...dealScope.params, pipeId]
    );
    const salesPipelineReport = {
      pipelineId: pipeId,
      pipelineName: activePipe?.name || 'Software Projects',
      stages: stageRows.map((sr) => ({
        stageId: sr.stage_id,
        name: sr.stage_name,
        count: Number(sr.deal_count),
        value: decimalToPresentationNumber(normalizeDecimalString(sr.stage_val)),
      })),
    };

    // 2. leadConversionReport
    const totalLeadsRow = await queryOne<{ total: number; converted: number }>(
      pool,
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN l.converted_at IS NOT NULL THEN 1 ELSE 0 END) AS converted
       FROM leads l
       WHERE l.deleted_at IS NULL AND ${leadScope.sql}`,
      leadScope.params
    );
    const totLeads = Number(totalLeadsRow?.total || 0);
    const convLeads = Number(totalLeadsRow?.converted || 0);
    const leadConversionReport = {
      totalLeads: totLeads,
      convertedLeads: convLeads,
      conversionRatePct: totLeads > 0 ? Math.round((convLeads / totLeads) * 1000) / 10 : 0,
    };

    // 3. salesByRepReport
    const repRows = await queryRows<any>(
      pool,
      `SELECT
         u.id, u.name, u.role, t.name AS team_name,
         COUNT(d.id) AS won_deals,
         COALESCE(SUM(COALESCE(d.closed_value_bdt, d.value)), '0.00') AS won_val
       FROM users u
       INNER JOIN teams t ON t.id = u.team_id
       LEFT JOIN deals d ON d.owner_id = u.id AND d.deleted_at IS NULL AND EXISTS (SELECT 1 FROM pipeline_stages won WHERE won.id = d.stage_id AND won.is_won = 1)
       LEFT JOIN pipeline_stages ps ON ps.id = d.stage_id AND ps.is_won = 1
       WHERE u.status = 'active' AND ${userScope.sql}
       GROUP BY u.id, u.name, u.role, t.name
       ORDER BY won_val DESC`,
      userScope.params
    );
    const salesByRepReport = {
      reps: repRows.map((r) => ({
        id: r.id,
        name: r.name,
        role: r.role,
        teamName: r.team_name,
        wonDeals: Number(r.won_deals),
        wonValue: decimalToPresentationNumber(normalizeDecimalString(r.won_val)),
      })),
    };

    // 4. salesByTeamReport
    const teamRows = await queryRows<any>(
      pool,
      `SELECT
         t.id, t.name,
         COUNT(DISTINCT u.id) AS members_count,
         COUNT(d.id) AS won_deals,
         COALESCE(SUM(COALESCE(d.closed_value_bdt, d.value)), '0.00') AS won_val
       FROM teams t
       INNER JOIN users u ON u.team_id = t.id AND u.status = 'active'
       LEFT JOIN deals d ON d.owner_id = u.id AND d.deleted_at IS NULL AND EXISTS (SELECT 1 FROM pipeline_stages won WHERE won.id = d.stage_id AND won.is_won = 1)
       LEFT JOIN pipeline_stages ps ON ps.id = d.stage_id AND ps.is_won = 1
       WHERE ${userScope.sql}
       GROUP BY t.id, t.name
       ORDER BY t.name ASC`,
      userScope.params
    );
    const salesByTeamReport = {
      teams: teamRows.map((t) => ({
        id: t.id,
        name: t.name,
        membersCount: Number(t.members_count),
        wonDeals: Number(t.won_deals),
        wonValue: decimalToPresentationNumber(normalizeDecimalString(t.won_val)),
      })),
    };

    // 5. leadSourceReport
    const sourceRows = await queryRows<any>(
      pool,
      `SELECT l.source, COUNT(*) AS cnt
       FROM leads l
       WHERE l.deleted_at IS NULL AND ${leadScope.sql}
       GROUP BY l.source
       ORDER BY cnt DESC`,
      leadScope.params
    );
    const leadSourceReport = {
      sources: sourceRows.map((s, idx) => ({
        source: s.source,
        count: Number(s.cnt),
        color: CHART_COLORS[idx % CHART_COLORS.length],
      })),
    };

    // 6. lostDealsReport
    const lostRows = await queryRows<any>(
      pool,
      `SELECT
         COALESCE(d.loss_reason, 'Unspecified') AS reason,
         COUNT(d.id) AS cnt,
         COALESCE(SUM(d.value), '0.00') AS lost_val
       FROM deals d
       INNER JOIN pipeline_stages ps ON ps.id = d.stage_id AND ps.is_lost = 1
       WHERE d.deleted_at IS NULL AND (${dealScope.sql})
       GROUP BY d.loss_reason
       ORDER BY cnt DESC`,
      dealScope.params
    );
    const lostDealsReport = {
      reasons: lostRows.map((lr) => ({
        reason: lr.reason,
        count: Number(lr.cnt),
        lostValue: decimalToPresentationNumber(normalizeDecimalString(lr.lost_val)),
      })),
    };

    const activityParent = buildParentScopeSql(actor, 'a');
    // 7. activitySummaryReport
    const actRows = await queryRows<any>(
      pool,
      `SELECT type, COUNT(*) AS cnt
       FROM activities a
       WHERE ${activityParent.sql}
       GROUP BY type
       ORDER BY cnt DESC`, activityParent.params
    );
    const activitySummaryReport = {
      activities: actRows.map((a) => ({
        type: a.type,
        count: Number(a.cnt),
      })),
    };

    return sendSuccess(res, {
      salesPipelineReport,
      leadConversionReport,
      salesByRepReport,
      salesByTeamReport,
      leadSourceReport,
      lostDealsReport,
      activitySummaryReport,
    });
  } catch (err) {
    next(err);
  }
});

dashboardReportsSearchRouter.get('/reports/:reportType', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const reportType = String(req.params.reportType);
    const now = new Date();
    const period = (['month', 'lastMonth', 'quarter', 'custom'].includes(String(req.query.period))
      ? req.query.period
      : 'month') as PeriodPreset;
    const range = getDhakaPeriodRange(
      period,
      now,
      typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
      typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined
    );

    const leadScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dealScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const userScope = buildOwnerScopeSql(actor, 'u.id');

    const requestedPipeId =
      typeof req.query.pipelineId === 'string' && req.query.pipelineId.trim()
        ? req.query.pipelineId.trim()
        : null;
    const activePipe = requestedPipeId
      ? await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE id = ? AND is_archived = 0 LIMIT 1`,
          [requestedPipeId]
        )
      : await queryOne<any>(
          pool,
          `SELECT id, name FROM pipelines WHERE is_archived = 0 ORDER BY is_default DESC, created_at ASC LIMIT 1`
        );
    const pipeId = activePipe?.id || 'pipe-1';

    if (reportType === 'overview' || reportType === 'funnel') {
      const stageRows = await queryRows<any>(
        pool,
        `SELECT
           ps.id AS stage_id,
           ps.name AS stage_name,
           ps.color,
           ps.stage_order,
           ps.is_won,
           ps.is_lost,
           COUNT(d.id) AS deal_count,
           COALESCE(SUM(d.value), '0.00') AS stage_val
         FROM pipeline_stages ps
         LEFT JOIN deals d
           ON d.stage_id = ps.id
          AND d.deleted_at IS NULL
          AND (${dealScope.sql})
         WHERE ps.pipeline_id = ?
         GROUP BY ps.id, ps.name, ps.color, ps.stage_order, ps.is_won, ps.is_lost
         ORDER BY ps.stage_order ASC`,
        [...dealScope.params, pipeId]
      );

      const firstCount = Number(stageRows[0]?.deal_count || 0);
      const stageBars = stageRows.map((sr, idx) => {
        const dec = normalizeDecimalString(sr.stage_val);
        const cnt = Number(sr.deal_count);
        return {
          stageId: sr.stage_id,
          label: sr.stage_name,
          name: sr.stage_name,
          count: cnt,
          value: decimalToPresentationNumber(dec),
          valueDecimal: dec,
          color: sr.color || CHART_COLORS[idx % CHART_COLORS.length],
          isWon: Boolean(sr.is_won),
          isLost: Boolean(sr.is_lost),
          conversionRatePct:
            idx === 0 ? (cnt > 0 ? 100 : 0) : firstCount > 0 ? Math.round((cnt / firstCount) * 100) : 0,
        };
      });

      const openStages = stageBars.filter((s) => !s.isWon && !s.isLost);
      const openCount = openStages.reduce((acc, s) => acc + s.count, 0);
      const openValueDec = sumDecimalStrings(openStages.map((s) => s.valueDecimal));

      const leadCountRow = await queryOne<{ cnt: number }>(
        pool,
        `SELECT COUNT(*) AS cnt FROM leads l
         WHERE l.deleted_at IS NULL AND l.created_at >= ? AND l.created_at < ? AND ${leadScope.sql}`,
        [range.startUtc, range.endExclusiveUtc, ...leadScope.params]
      );
      const totalLeads = Number(leadCountRow?.cnt || 0);

      const closedSummary = await queryOne<any>(
        pool,
        `SELECT
           SUM(CASE WHEN ps.is_won = 1 THEN 1 ELSE 0 END) AS won_cnt,
           SUM(CASE WHEN ps.is_lost = 1 THEN 1 ELSE 0 END) AS lost_cnt,
           COALESCE(SUM(CASE WHEN ps.is_won = 1 THEN COALESCE(d.closed_value_bdt, d.value) ELSE 0 END), '0.00') AS won_val
         FROM deals d
         INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
         WHERE d.deleted_at IS NULL
           AND d.closed_at >= ? AND d.closed_at < ?
           AND ${dealScope.sql}`,
        [range.startUtc, range.endExclusiveUtc, ...dealScope.params]
      );

      const dealsWon = Number(closedSummary?.won_cnt || 0);
      const dealsLost = Number(closedSummary?.lost_cnt || 0);
      const closedDenom = dealsWon + dealsLost;
      const winRatePct = closedDenom > 0 ? Math.round((dealsWon / closedDenom) * 1000) / 10 : 0;
      const wonValDec = normalizeDecimalString(closedSummary?.won_val || '0.00');

      const sourceRows = await queryRows<any>(
        pool,
        `SELECT l.source, COUNT(*) AS cnt
         FROM leads l
         WHERE l.deleted_at IS NULL AND l.created_at >= ? AND l.created_at < ? AND ${leadScope.sql}
         GROUP BY l.source
         ORDER BY cnt DESC`,
        [range.startUtc, range.endExclusiveUtc, ...leadScope.params]
      );
      const sourceSegments = sourceRows.map((sr, idx) => ({
        label: sr.source,
        count: Number(sr.cnt),
        percent: totalLeads > 0 ? Math.round((Number(sr.cnt) / totalLeads) * 1000) / 10 : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));

      return sendSuccess(res, {
        pipelineId: pipeId,
        pipelineName: activePipe?.name || 'Software Projects',
        totalLeads,
        dealsWon,
        dealsLost,
        winRatePct,
        totalWonValue: decimalToPresentationNumber(wonValDec),
        totalWonValueDecimal: wonValDec,
        openPipelineCount: openCount,
        openPipelineValue: decimalToPresentationNumber(openValueDec),
        openPipelineValueDecimal: openValueDec,
        stageBars,
        funnelStages: openStages,
        sourceSegments,
      });
    }

    if (reportType === 'sources') {
      const leadRows = await queryRows<any>(
        pool,
        `SELECT l.source, COUNT(*) AS leads_count
         FROM leads l
         WHERE l.deleted_at IS NULL AND l.created_at >= ? AND l.created_at < ? AND ${leadScope.sql}
         GROUP BY l.source
         ORDER BY leads_count DESC`,
        [range.startUtc, range.endExclusiveUtc, ...leadScope.params]
      );

      const wonBySourceRows = await queryRows<any>(
        pool,
        `SELECT
           COALESCE(d.origin_source, l.source, 'Website') AS source,
           COUNT(DISTINCT d.id) AS won_deals,
           COALESCE(SUM(COALESCE(d.closed_value_bdt, d.value)), '0.00') AS won_revenue_bdt
         FROM deals d
         INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
         LEFT JOIN leads l ON l.id = d.origin_lead_id OR l.converted_deal_id = d.id
         WHERE d.deleted_at IS NULL AND ps.is_won = 1
           AND d.closed_at >= ? AND d.closed_at < ?
           AND ${dealScope.sql}
         GROUP BY COALESCE(d.origin_source, l.source, 'Website')`,
        [range.startUtc, range.endExclusiveUtc, ...dealScope.params]
      );

      const totalLeads = leadRows.reduce((s, r) => s + Number(r.leads_count), 0);
      const allSources = Array.from(
        new Set([...leadRows.map((r) => r.source), ...wonBySourceRows.map((r) => r.source)])
      );

      const rows = allSources.map((src) => {
        const lRow = leadRows.find((r) => r.source === src);
        const wRow = wonBySourceRows.find((r) => r.source === src);
        const lCount = Number(lRow?.leads_count || 0);
        const wCount = Number(wRow?.won_deals || 0);
        const revDec = normalizeDecimalString(wRow?.won_revenue_bdt || '0.00');
        return {
          source: src,
          leadsCount: lCount,
          sharePercent: totalLeads > 0 ? Math.round((lCount / totalLeads) * 1000) / 10 : 0,
          wonDeals: wCount,
          conversionRatePercent: lCount > 0 ? Math.round((wCount / lCount) * 1000) / 10 : 0,
          wonRevenue: decimalToPresentationNumber(revDec),
          wonRevenueDecimal: revDec,
        };
      });

      return sendSuccess(res, { totalLeads, sources: rows });
    }

    if (reportType === 'performance') {
      const rows = await queryRows<any>(
        pool,
        `SELECT
           u.id AS user_id,
           u.name AS user_name,
           u.role,
           t.name AS team_name,
           (
             SELECT COUNT(*) FROM leads l
             WHERE l.deleted_at IS NULL AND l.owner_id = u.id
               AND l.created_at >= ? AND l.created_at < ?
           ) AS leads_handled,
           (
             SELECT COUNT(*) FROM activities a
             WHERE a.actor_id = u.id
               AND a.timestamp >= ? AND a.timestamp < ?
           ) AS activities_logged,
           (
             SELECT COUNT(*) FROM deals d
             INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
             WHERE d.deleted_at IS NULL AND ps.is_won = 1
               AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
               AND d.closed_at >= ? AND d.closed_at < ?
           ) AS won_deals,
           (
             SELECT COUNT(*) FROM deals d
             INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
             WHERE d.deleted_at IS NULL AND ps.is_lost = 1
               AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
               AND d.closed_at >= ? AND d.closed_at < ?
           ) AS lost_deals,
           COALESCE((
             SELECT SUM(COALESCE(d.closed_value_bdt, d.value))
             FROM deals d
             INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
             WHERE d.deleted_at IS NULL AND ps.is_won = 1
               AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
               AND d.closed_at >= ? AND d.closed_at < ?
           ), '0.00') AS won_revenue_bdt
         FROM users u
         INNER JOIN teams t ON t.id = u.team_id
         WHERE u.role != 'admin' AND ${userScope.sql}
         ORDER BY won_revenue_bdt DESC, leads_handled DESC`,
        [
          range.startUtc,
          range.endExclusiveUtc,
          range.startUtc,
          range.endExclusiveUtc,
          range.startUtc,
          range.endExclusiveUtc,
          range.startUtc,
          range.endExclusiveUtc,
          range.startUtc,
          range.endExclusiveUtc,
          ...userScope.params,
        ]
      );

      const reps = rows.map((r) => {
        const wins = Number(r.won_deals || 0);
        const losses = Number(r.lost_deals || 0);
        const denom = wins + losses;
        const revDec = normalizeDecimalString(r.won_revenue_bdt);
        return {
          userId: r.user_id,
          name: r.user_name,
          role: r.role,
          teamName: r.team_name,
          leadsHandled: Number(r.leads_handled || 0),
          activitiesLogged: Number(r.activities_logged || 0),
          wonDeals: wins,
          lostDeals: losses,
          winRatePercent: denom > 0 ? Math.round((wins / denom) * 1000) / 10 : null,
          wonRevenue: decimalToPresentationNumber(revDec),
          wonRevenueDecimal: revDec,
        };
      });

      return sendSuccess(res, { salespeople: reps });
    }

    if (reportType === 'targets') {
      const month =
        typeof req.query.month === 'string' && isValidMonthKey(req.query.month)
          ? req.query.month
          : range.startKey.slice(0, 7);
      const [yearNum, monthNum] = month.split('-').map(Number);
      const endDate = new Date(Date.UTC(yearNum, monthNum, 0)).toISOString().slice(0, 10);
      const { startUtc, endExclusiveUtc } = dhakaDateRangeToUtcBounds(`${month}-01`, endDate);

      const rows = await queryRows<any>(
        pool,
        `SELECT
           u.id AS user_id,
           u.name AS user_name,
           u.role,
           t.name AS team_name,
           COALESCE(mt.target_amount_bdt, '0.00') AS target_bdt,
           COALESCE((
             SELECT SUM(COALESCE(d.closed_value_bdt, d.value))
             FROM deals d
             INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
             WHERE d.deleted_at IS NULL AND ps.is_won = 1
               AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
               AND d.closed_at >= ? AND d.closed_at < ?
           ), '0.00') AS achieved_bdt
         FROM users u
         INNER JOIN teams t ON t.id = u.team_id
         LEFT JOIN monthly_sales_targets mt ON mt.user_id = u.id AND mt.target_month = ?
         WHERE u.status = 'active' AND u.role != 'admin' AND ${userScope.sql}
         ORDER BY t.name ASC, u.name ASC`,
        [startUtc, endExclusiveUtc, month, ...userScope.params]
      );

      const targets = rows.map((r) => {
        const tgtDec = normalizeDecimalString(r.target_bdt);
        const achDec = normalizeDecimalString(r.achieved_bdt);
        const tgtNum = decimalToPresentationNumber(tgtDec);
        const achNum = decimalToPresentationNumber(achDec);
        return {
          userId: r.user_id,
          name: r.user_name,
          teamName: r.team_name,
          month,
          target: tgtNum,
          targetDecimal: tgtDec,
          achieved: achNum,
          achievedDecimal: achDec,
          percent: tgtNum > 0 ? Math.round((achNum / tgtNum) * 100) : null,
        };
      });

      return sendSuccess(res, { month, targets });
    }

    if (reportType === 'loss') {
      const lossRows = await queryRows<any>(
        pool,
        `SELECT
           COALESCE(d.loss_reason, 'Other') AS reason,
           COUNT(*) AS lost_count,
           COALESCE(SUM(COALESCE(d.closed_value_bdt, d.value)), '0.00') AS lost_val_bdt
         FROM deals d
         INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
         WHERE d.deleted_at IS NULL AND ps.is_lost = 1
           AND d.closed_at >= ? AND d.closed_at < ?
           AND ${dealScope.sql}
         GROUP BY COALESCE(d.loss_reason, 'Other')
         ORDER BY lost_count DESC`,
        [range.startUtc, range.endExclusiveUtc, ...dealScope.params]
      );

      const totalLost = lossRows.reduce((s, r) => s + Number(r.lost_count), 0);
      const reasons = lossRows.map((r) => {
        const cnt = Number(r.lost_count);
        const dec = normalizeDecimalString(r.lost_val_bdt);
        return {
          reason: r.reason,
          lostDeals: cnt,
          sharePercent: totalLost > 0 ? Math.round((cnt / totalLost) * 1000) / 10 : 0,
          lostValue: decimalToPresentationNumber(dec),
          lostValueDecimal: dec,
        };
      });

      return sendSuccess(res, { totalLost, reasons });
    }

    if (reportType === 'forecast') {
      const today = dhakaDateKey(now);
      const [year, month] = today.split('-').map(Number);
      const thisMonthStart = `${today.slice(0, 7)}-01`;
      const thisMonthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      const nextMonthStartObj = new Date(Date.UTC(year, month, 1));
      const nextMonthEndObj = new Date(Date.UTC(year, month + 1, 0));
      const nextMonthStart = nextMonthStartObj.toISOString().slice(0, 10);
      const nextMonthEnd = nextMonthEndObj.toISOString().slice(0, 10);

      const fetchBucket = async (startDate: string, endDate: string, label: string) => {
        const rows = await queryRows<any>(
          pool,
          `SELECT
             d.id, d.title, d.value, d.probability, d.expected_close,
             ps.id AS stage_id, ps.name AS stage_name, ps.probability AS stage_prob
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           WHERE d.deleted_at IS NULL
             AND ps.is_won = 0 AND ps.is_lost = 0
             AND d.expected_close >= ? AND d.expected_close <= ?
             AND ${dealScope.sql}
           ORDER BY d.expected_close ASC`,
          [startDate, endDate, ...dealScope.params]
        );

        const totalValDec = sumDecimalStrings(rows.map((r) => r.value));
        const weightedValDec = sumDecimalStrings(
          rows.map((r) =>
            weightedDecimalValue(r.value, Number(r.probability ?? r.stage_prob ?? 50))
          )
        );

        const byStageMap = new Map<
          string,
          { stageId: string; stageName: string; count: number; valueList: string[]; weightedList: string[] }
        >();
        for (const r of rows) {
          const entry = byStageMap.get(r.stage_id) || {
            stageId: r.stage_id as string,
            stageName: r.stage_name as string,
            count: 0,
            valueList: [] as string[],
            weightedList: [] as string[],
          };
          entry.count++;
          entry.valueList.push(String(r.value));
          entry.weightedList.push(
            weightedDecimalValue(r.value, Number(r.probability ?? r.stage_prob ?? 50))
          );
          byStageMap.set(r.stage_id, entry);
        }

        const stages = Array.from(byStageMap.values()).map((st) => {
          const sDec = sumDecimalStrings(st.valueList);
          const wDec = sumDecimalStrings(st.weightedList);
          return {
            stageId: st.stageId,
            stageName: st.stageName,
            count: st.count,
            value: decimalToPresentationNumber(sDec),
            valueDecimal: sDec,
            weightedValue: decimalToPresentationNumber(wDec),
            weightedValueDecimal: wDec,
          };
        });

        return {
          label,
          startDate,
          endDate,
          dealsCount: rows.length,
          totalValue: decimalToPresentationNumber(totalValDec),
          totalValueDecimal: totalValDec,
          weightedValue: decimalToPresentationNumber(weightedValDec),
          weightedValueDecimal: weightedValDec,
          stages,
        };
      };

      const thisMonthBucket = await fetchBucket(thisMonthStart, thisMonthEnd, `This Month (${thisMonthStart.slice(0, 7)})`);
      const nextMonthBucket = await fetchBucket(nextMonthStart, nextMonthEnd, `Next Month (${nextMonthStart.slice(0, 7)})`);

      return sendSuccess(res, {
        thisMonth: thisMonthBucket,
        nextMonth: nextMonthBucket,
      });
    }

    throw AppError.notFound(`Unknown reportType "${reportType}".`);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// PROTECTED GLOBAL SEARCH (GET /api/v1/search?q=...)
// ============================================================================

dashboardReportsSearchRouter.get('/search', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      return sendSuccess(res, { leads: [], deals: [], contacts: [], companies: [] });
    }

    const likeTerm = `%${q}%`;
    const lScope = buildOwnerScopeSql(actor, 'l.owner_id');
    const dScope = buildOwnerScopeSql(actor, 'd.owner_id');
    const cScope = buildOwnerScopeSql(actor, 'c.owner_id');
    const compScope = buildOwnerScopeSql(actor, 'comp.owner_id');

    const [leadRows, dealRows, contactRows, companyRows] = await Promise.all([
      queryRows<any>(
        pool,
        `SELECT l.*, u.name AS owner_name
         FROM leads l INNER JOIN users u ON u.id = l.owner_id
         WHERE l.deleted_at IS NULL AND ${lScope.sql}
           AND (l.name LIKE ? OR l.company LIKE ? OR l.phone LIKE ? OR l.email LIKE ?)
         ORDER BY l.created_at DESC LIMIT 10`,
        [...lScope.params, likeTerm, likeTerm, likeTerm, likeTerm]
      ),
      queryRows<any>(
        pool,
        `SELECT d.*, u.name AS owner_name
         FROM deals d INNER JOIN users u ON u.id = d.owner_id
         WHERE d.deleted_at IS NULL AND ${dScope.sql}
           AND (d.title LIKE ? OR d.company_name LIKE ? OR d.contact_name LIKE ?)
         ORDER BY d.created_at DESC LIMIT 10`,
        [...dScope.params, likeTerm, likeTerm, likeTerm]
      ),
      queryRows<any>(
        pool,
        `SELECT c.*, u.name AS owner_name
         FROM contacts c INNER JOIN users u ON u.id = c.owner_id
         WHERE c.deleted_at IS NULL AND c.merged_into_contact_id IS NULL AND ${cScope.sql}
           AND (c.name LIKE ? OR c.company_name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)
         ORDER BY c.created_at DESC LIMIT 10`,
        [...cScope.params, likeTerm, likeTerm, likeTerm, likeTerm]
      ),
      queryRows<any>(
        pool,
        `SELECT comp.*, u.name AS owner_name, 0 AS contacts_count, 0 AS deals_count, '0.00' AS open_deals_value
         FROM companies comp INNER JOIN users u ON u.id = comp.owner_id
         WHERE comp.deleted_at IS NULL AND ${compScope.sql}
           AND (comp.name LIKE ? OR comp.industry LIKE ?)
         ORDER BY comp.created_at DESC LIMIT 10`,
        [...compScope.params, likeTerm, likeTerm]
      ),
    ]);

    return sendSuccess(res, {
      leads: leadRows.map(mapLeadRowToDto),
      deals: dealRows.map((d) => mapDealRowToDto(d, [])),
      contacts: contactRows.map(mapContactRowToDto),
      companies: companyRows.map(mapCompanyRowToDto),
    });
  } catch (err) {
    next(err);
  }
});
