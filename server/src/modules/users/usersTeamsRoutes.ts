import crypto from 'node:crypto';
import { Router } from 'express';
import { getPool, executeSql, queryOne, queryRows, withTransaction } from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import { enqueueOutboxEvent, writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, requireRoles } from '../../middleware/authMiddleware';
import { assertRole, buildOwnerScopeSql, canAccessOwner } from '../../policies/scopePolicy';
import { hashPassword } from '../../utils/crypto';
import { isValidBDPhone, isValidEmail, normalizeBDPhone, normalizeEmail } from '../../utils/identity';
import {
  dhakaDateKey,
  dhakaDateRangeToUtcBounds,
  decimalToPresentationNumber,
  isValidMonthKey,
  normalizeDecimalString,
} from '../../utils/datesAndMoney';

export const usersTeamsRouter = Router();

/**
 * Lookup permitted assignees for the current caller (own user for Executive, team for Manager, all active for Admin).
 */
usersTeamsRouter.get('/lookups/assignees', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const ids = actor.assignableOwnerIds.length > 0 ? actor.assignableOwnerIds : ['__NONE__'];
    const placeholders = ids.map(() => '?').join(', ');
    const rows = await queryRows<any>(
      pool,
      `SELECT u.id, u.name, u.email, u.role, u.team_id AS teamId, t.name AS teamName, u.status, u.avatar
       FROM users u
       INNER JOIN teams t ON t.id = u.team_id
       WHERE u.id IN (${placeholders}) AND u.status = 'active'
       ORDER BY u.name ASC`,
      ids
    );
    return sendSuccess(res, rows);
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.get('/users', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const month = typeof req.query.month === 'string' && isValidMonthKey(req.query.month)
      ? req.query.month
      : dhakaDateKey(new Date()).slice(0, 7);

    const [yearNum, monthNum] = month.split('-').map(Number);
    const endDate = new Date(Date.UTC(yearNum, monthNum, 0)).toISOString().slice(0, 10);
    const { startUtc, endExclusiveUtc } = dhakaDateRangeToUtcBounds(`${month}-01`, endDate);

    const scope = buildOwnerScopeSql(actor, 'u.id');

    const rows = await queryRows<any>(
      pool,
      `SELECT
         u.id, u.name, u.email, u.avatar, u.role, u.team_id, t.name AS team_name,
         u.status, u.phone, u.designation, u.version,
         COALESCE(mt.target_amount_bdt, '0.00') AS target_amount_bdt,
         COALESCE((
           SELECT SUM(COALESCE(d.closed_value_bdt, d.value))
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           WHERE d.deleted_at IS NULL
             AND ps.is_won = 1
             AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
             AND d.closed_at >= ? AND d.closed_at < ?
         ), '0.00') AS achieved_amount_bdt
       FROM users u
       INNER JOIN teams t ON t.id = u.team_id
       LEFT JOIN monthly_sales_targets mt ON mt.user_id = u.id AND mt.target_month = ?
       WHERE ${scope.sql}
       ORDER BY FIELD(u.role, 'admin', 'manager', 'executive'), u.name ASC`,
      [startUtc, endExclusiveUtc, month, ...scope.params]
    );

    const formatted = rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      avatar: r.avatar || '',
      role: r.role,
      teamId: r.team_id,
      teamName: r.team_name,
      status: r.status,
      phone: r.phone || undefined,
      designation: r.designation || undefined,
      version: Number(r.version),
      targetThisMonth: decimalToPresentationNumber(r.target_amount_bdt),
      targetThisMonthDecimal: normalizeDecimalString(r.target_amount_bdt),
      achievedThisMonth: decimalToPresentationNumber(r.achieved_amount_bdt),
      achievedThisMonthDecimal: normalizeDecimalString(r.achieved_amount_bdt),
    }));

    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.post('/users', requireAuth, requireRoles('admin'), async (req, res, next) => {
  try {
    const actor = req.actor!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const role = req.body?.role;
    const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) throw AppError.validation('An initial password of at least 8 characters is required.', {password:'Enter a password of at least 8 characters.'});
    const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const designation = typeof req.body?.designation === 'string' ? req.body.designation.trim() : '';
    const targetThisMonth = req.body?.targetThisMonth !== undefined ? normalizeDecimalString(req.body.targetThisMonth) : '1000000.00';

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = 'Full name is required.';
    if (!email || !isValidEmail(email)) fieldErrors.email = 'Valid corporate email is required.';
    if (!['admin', 'manager', 'executive'].includes(role)) fieldErrors.role = 'Choose a valid role.';
    if (!teamId) fieldErrors.teamId = 'Choose a valid team.';
    if (rawPhone && !isValidBDPhone(rawPhone)) fieldErrors.phone = 'Enter a valid Bangladesh phone number.';
    if (Object.keys(fieldErrors).length > 0) {
      throw AppError.validation('Invalid user account details.', fieldErrors);
    }

    const passwordHash = await hashPassword(password);
    const currentMonth = dhakaDateKey(new Date()).slice(0, 7);

    const created = await withTransaction(async (conn) => {
      const team = await queryOne<any>(conn, `SELECT id, name FROM teams WHERE id = ? LIMIT 1`, [teamId]);
      if (!team) {
        throw AppError.validation('Selected team does not exist.', { teamId: 'Team not found.' });
      }

      const dupEmail = await queryOne<any>(conn, `SELECT id FROM users WHERE email = ? LIMIT 1`, [email]);
      if (dupEmail) {
        throw AppError.validation('A user with this email already exists.', {
          email: 'Email already registered.',
        });
      }

      const id = `u-${crypto.randomUUID()}`;
      const avatar =
        typeof req.body?.avatar === 'string' && req.body.avatar.trim()
          ? req.body.avatar.trim()
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

      await executeSql(
        conn,
        `INSERT INTO users
          (id, name, email, password_hash, avatar, role, team_id, status, phone, designation, version)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, 1)`,
        [
          id,
          name,
          email,
          passwordHash,
          avatar,
          role,
          team.id,
          rawPhone ? normalizeBDPhone(rawPhone) : null,
          designation || null,
        ]
      );

      await executeSql(
        conn,
        `INSERT INTO monthly_sales_targets
          (id, user_id, team_id, target_month, target_amount_bdt, set_by_id, version)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [`tgt-${crypto.randomUUID()}`, id, team.id, currentMonth, targetThisMonth, actor.user.id]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'User',
        entityId: id,
        entityTitle: `${name} (${role})`,
        action: 'create',
        newValue: `${name} <${email}> [${role} @ ${team.name}]`,
        requestId: req.requestId,
      });

      return {
        id,
        name,
        email: email!,
        avatar,
        role,
        teamId: team.id,
        teamName: team.name,
        status: 'active' as const,
        phone: rawPhone ? normalizeBDPhone(rawPhone) : undefined,
        designation: designation || undefined,
        targetThisMonth: decimalToPresentationNumber(targetThisMonth),
        targetThisMonthDecimal: targetThisMonth,
        achievedThisMonth: 0,
        version: 1,
      };
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.patch('/users/:id', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const targetUserId = String(req.params.id);

    // Non-admins can only update their own basic profile fields, or managers can update their team member's target via /targets
    const isSelfBasicUpdate =
      actor.user.id === targetUserId &&
      !('role' in (req.body || {})) &&
      !('teamId' in (req.body || {})) &&
      !('status' in (req.body || {})) &&
      !('targetThisMonth' in (req.body || {}));

    const isManagerTargetOnlyUpdate =
      actor.user.role === 'manager' &&
      canAccessOwner(actor, targetUserId) &&
      Object.keys(req.body || {}).every((k) => ['targetThisMonth', 'version'].includes(k));

    if (!isSelfBasicUpdate && !isManagerTargetOnlyUpdate) {
      assertRole(actor, ['admin'], 'Only Administrators can modify user roles, teams, or accounts.');
    }

    const currentMonth = dhakaDateKey(new Date()).slice(0, 7);

    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(
        conn,
        `SELECT u.*, t.name AS team_name
         FROM users u
         INNER JOIN teams t ON t.id = u.team_id
         WHERE u.id = ?
         FOR UPDATE`,
        [targetUserId]
      );
      if (!existing) throw AppError.notFound('User not found.');

      if (req.body?.version !== undefined && Number(req.body.version) !== Number(existing.version)) {
        throw AppError.versionConflict(Number(existing.version));
      }

      const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
      const nextRole =
        actor.user.role === 'admin' && ['admin', 'manager', 'executive'].includes(req.body?.role)
          ? req.body.role
          : existing.role;
      let nextTeamId = existing.team_id;
      let nextTeamName = existing.team_name;

      if (actor.user.role === 'admin' && typeof req.body?.teamId === 'string' && req.body.teamId !== existing.team_id) {
        const tm = await queryOne<any>(conn, `SELECT id, name FROM teams WHERE id = ? LIMIT 1`, [
          req.body.teamId,
        ]);
        if (!tm) throw AppError.validation('Team not found.', { teamId: 'Invalid team.' });
        nextTeamId = tm.id;
        nextTeamName = tm.name;
      }

      const nextPhone =
        req.body?.phone !== undefined
          ? req.body.phone
            ? normalizeBDPhone(String(req.body.phone))
            : null
          : existing.phone;
      const nextDesignation =
        req.body?.designation !== undefined ? String(req.body.designation).trim() : existing.designation;

      await executeSql(
        conn,
        `UPDATE users
         SET name = ?, role = ?, team_id = ?, phone = ?, designation = ?, version = version + 1
         WHERE id = ?`,
        [nextName, nextRole, nextTeamId, nextPhone, nextDesignation, targetUserId]
      );

      let targetDec = '0.00';
      if (req.body?.targetThisMonth !== undefined) {
        targetDec = normalizeDecimalString(req.body.targetThisMonth);
        await executeSql(
          conn,
          `INSERT INTO monthly_sales_targets
            (id, user_id, team_id, target_month, target_amount_bdt, set_by_id, version)
           VALUES (?, ?, ?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE
            target_amount_bdt = VALUES(target_amount_bdt),
            team_id = VALUES(team_id),
            set_by_id = VALUES(set_by_id),
            version = version + 1`,
          [`tgt-${crypto.randomUUID()}`, targetUserId, nextTeamId, currentMonth, targetDec, actor.user.id]
        );
      } else {
        const tRow = await queryOne<any>(
          conn,
          `SELECT target_amount_bdt FROM monthly_sales_targets WHERE user_id = ? AND target_month = ? LIMIT 1`,
          [targetUserId, currentMonth]
        );
        targetDec = tRow ? normalizeDecimalString(tRow.target_amount_bdt) : '0.00';
      }

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'User',
        entityId: targetUserId,
        entityTitle: nextName,
        action: 'update',
        fieldChanged: nextRole !== existing.role ? 'role' : nextTeamId !== existing.team_id ? 'team' : 'account',
        oldValue: `${existing.role} @ ${existing.team_name}`,
        newValue: `${nextRole} @ ${nextTeamName}`,
        requestId: req.requestId,
      });

      return {
        id: targetUserId,
        name: nextName,
        email: existing.email,
        avatar: existing.avatar || '',
        role: nextRole,
        teamId: nextTeamId,
        teamName: nextTeamName,
        status: existing.status,
        phone: nextPhone || undefined,
        designation: nextDesignation || undefined,
        targetThisMonth: decimalToPresentationNumber(targetDec),
        targetThisMonthDecimal: targetDec,
        version: Number(existing.version) + 1,
      };
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Atomic User Deactivation with mandatory work reassignment, session revocation & reminder invalidation.
 */
usersTeamsRouter.post(
  '/users/:id/deactivate',
  requireAuth,
  requireRoles('admin'),
  async (req, res, next) => {
    try {
      const actor = req.actor!;
      const userIdToDeactivate = String(req.params.id);
      const reassignToUserId =
        typeof req.body?.reassignToUserId === 'string' ? req.body.reassignToUserId.trim() : '';

      if (!reassignToUserId) {
        throw AppError.validation(
          'An active replacement owner (reassignToUserId) is required before deactivating a user.',
          { reassignToUserId: 'Select an active user to receive open work.' }
        );
      }
      if (reassignToUserId === userIdToDeactivate) {
        throw AppError.validation('Cannot reassign open work to the same user being deactivated.', {
          reassignToUserId: 'Choose a different active user.',
        });
      }

      const result = await withTransaction(async (conn) => {
        // Lock both users in deterministic ID order to prevent deadlocks
        const lockOrder = [userIdToDeactivate, reassignToUserId].sort();
        await queryRows(
          conn,
          `SELECT id, name, status, role, version FROM users WHERE id IN (?, ?) ORDER BY id FOR UPDATE`,
          lockOrder
        );

        const targetUser = await queryOne<any>(
          conn,
          `SELECT id, name, status, role, version FROM users WHERE id = ? LIMIT 1`,
          [userIdToDeactivate]
        );
        if (!targetUser) throw AppError.notFound('User to deactivate was not found.');
        if (targetUser.status === 'deactivated') {
          throw AppError.badRequest('User account is already deactivated.');
        }
        if (
          req.body?.version !== undefined &&
          Number(req.body.version) !== Number(targetUser.version)
        ) {
          throw AppError.versionConflict(Number(targetUser.version));
        }

        const replacementUser = await queryOne<any>(
          conn,
          `SELECT id, name, status, role, team_id FROM users WHERE id = ? LIMIT 1`,
          [reassignToUserId]
        );
        if (!replacementUser || replacementUser.status !== 'active') {
          throw AppError.validation('Replacement user must be an active account.', {
            reassignToUserId: 'Selected replacement user is not active.',
          });
        }

        // 1. Reassign unconverted, non-deleted leads
        const leadsRes = await executeSql(
          conn,
          `UPDATE leads
           SET owner_id = ?, updated_by_id = ?, version = version + 1
           WHERE owner_id = ? AND converted_at IS NULL AND deleted_at IS NULL`,
          [replacementUser.id, actor.user.id, targetUser.id]
        );

        // 2. Reassign open (non-won, non-lost), non-deleted deals
        const dealsRes = await executeSql(
          conn,
          `UPDATE deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           SET d.owner_id = ?, d.updated_by_id = ?, d.version = d.version + 1
           WHERE d.owner_id = ? AND d.deleted_at IS NULL AND ps.is_won = 0 AND ps.is_lost = 0`,
          [replacementUser.id, actor.user.id, targetUser.id]
        );

        const reassignedTasks = await queryRows<any>(conn, `SELECT id FROM tasks WHERE assignee_id = ? AND status != 'completed' FOR UPDATE`, [targetUser.id]);
        // 3. Reassign unfinished tasks and increment schedule_version so queued reminders for old user are invalidated
        const tasksRes = await executeSql(
          conn,
          `UPDATE tasks
           SET assignee_id = ?, schedule_version = schedule_version + 1, version = version + 1
           WHERE assignee_id = ? AND status != 'completed'`,
          [replacementUser.id, targetUser.id]
        );

        // Cancel pending reminder delivery rows for the deactivated user
        await executeSql(
          conn,
          `UPDATE task_reminder_deliveries
           SET status = 'cancelled'
           WHERE recipient_id = ? AND status = 'pending'`,
          [targetUser.id]
        );

        const replacementTasks = reassignedTasks.length ? await queryRows<any>(conn, `SELECT id, schedule_version, assignee_id, due_at FROM tasks WHERE id IN (${reassignedTasks.map(()=>'?').join(',')})`, reassignedTasks.map(task=>task.id)) : [];
        for (const task of replacementTasks) {
          await enqueueOutboxEvent(conn, 'TASK_REMINDER_SCHEDULE', {taskId:task.id, scheduleVersion:Number(task.schedule_version), assigneeId:task.assignee_id}, new Date(Math.max(Date.now(), new Date(task.due_at).getTime()-30*60*1000)));
        }

        // 4. Reassign scheduled future meetings and active contacts/companies
        const meetingsRes = await executeSql(
          conn,
          `UPDATE meetings
           SET owner_id = ?, version = version + 1
           WHERE owner_id = ? AND status = 'scheduled'`,
          [replacementUser.id, targetUser.id]
        );
        await executeSql(
          conn,
          `UPDATE contacts SET owner_id = ?, version = version + 1 WHERE owner_id = ? AND deleted_at IS NULL`,
          [replacementUser.id, targetUser.id]
        );
        await executeSql(
          conn,
          `UPDATE companies SET owner_id = ?, version = version + 1 WHERE owner_id = ? AND deleted_at IS NULL`,
          [replacementUser.id, targetUser.id]
        );

        // 5. Mark user deactivated & revoke all sessions
        await executeSql(
          conn,
          `UPDATE users
           SET status = 'deactivated',
               deactivated_at = NOW(3),
               deactivated_by_id = ?,
               reassigned_to_id = ?,
               version = version + 1
           WHERE id = ?`,
          [actor.user.id, replacementUser.id, targetUser.id]
        );

        await executeSql(
          conn,
          `UPDATE user_sessions SET revoked_at = NOW(3) WHERE user_id = ? AND revoked_at IS NULL`,
          [targetUser.id]
        );

        await writeAuditLog(conn, {
          actorId: actor.user.id,
          actorName: actor.user.name,
          entityType: 'User',
          entityId: targetUser.id,
          entityTitle: targetUser.name,
          action: 'deactivate',
          fieldChanged: 'status',
          oldValue: 'active',
          newValue: `deactivated (reassigned to ${replacementUser.name})`,
          changes: {
            status: { old: 'active', new: 'deactivated' },
            reassignToUserId: { old: targetUser.id, new: replacementUser.id },
            reassignedCounts: {
              old: null,
              new: {
                leads: leadsRes.affectedRows,
                openDeals: dealsRes.affectedRows,
                tasks: tasksRes.affectedRows,
                meetings: meetingsRes.affectedRows,
              },
            },
          },
          requestId: req.requestId,
        });

        await enqueueOutboxEvent(conn, 'LEAD_ASSIGNED', {
          recipientId: replacementUser.id,
          title: `Work reassigned from ${targetUser.name}`,
          message: `${leadsRes.affectedRows} unconverted leads, ${dealsRes.affectedRows} open deals, and ${tasksRes.affectedRows} open tasks were reassigned to you.`,
          link: '/leads',
        });

        return {
          deactivatedUserId: targetUser.id,
          reassignedToUserId: replacementUser.id,
          reassignedToName: replacementUser.name,
          reassignedCounts: {
            leads: leadsRes.affectedRows,
            openDeals: dealsRes.affectedRows,
            tasks: tasksRes.affectedRows,
            meetings: meetingsRes.affectedRows,
          },
        };
      });

      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
);

usersTeamsRouter.get('/teams', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const pool = getPool();
    const currentMonth = dhakaDateKey(new Date()).slice(0, 7);
    const [yearNum, monthNum] = currentMonth.split('-').map(Number);
    const endDate = new Date(Date.UTC(yearNum, monthNum, 0)).toISOString().slice(0, 10);
    const { startUtc, endExclusiveUtc } = dhakaDateRangeToUtcBounds(`${currentMonth}-01`, endDate);

    let whereSql = '1=1';
    const params: any[] = [];
    if (actor.user.role !== 'admin') {
      whereSql = '(t.id = ? OR t.manager_id = ?)';
      params.push(actor.user.teamId, actor.user.id);
    }

    const teams = await queryRows<any>(
      pool,
      `SELECT t.id, t.name, t.manager_id, m.name AS manager_name, t.version
       FROM teams t
       LEFT JOIN users m ON m.id = t.manager_id
       WHERE ${whereSql}
       ORDER BY t.name ASC`,
      params
    );

    const users = await queryRows<any>(
      pool,
      `SELECT u.id, u.team_id, u.status, u.role, COALESCE(mt.target_amount_bdt, '0.00') AS target_amount_bdt
       FROM users u
       LEFT JOIN monthly_sales_targets mt ON mt.user_id = u.id AND mt.target_month = ?`,
      [currentMonth]
    );

    const result = [];
    for (const t of teams) {
      const members = users.filter((u) => u.team_id === t.id);
      const salesMembers = members.filter((u) => u.status === 'active' && u.role !== 'admin');
      const totalTarget = salesMembers.reduce(
        (acc, u) => acc + decimalToPresentationNumber(u.target_amount_bdt),
        0
      );

      const stats = await queryOne<any>(
        pool,
        `SELECT
           (SELECT COUNT(*) FROM leads l INNER JOIN users lu ON lu.id = l.owner_id WHERE l.deleted_at IS NULL AND lu.team_id = ? AND l.created_at >= ? AND l.created_at < ?) AS new_leads_count,
           (SELECT COUNT(*) FROM deals d INNER JOIN pipeline_stages ps ON ps.id = d.stage_id INNER JOIN users du ON du.id = COALESCE(d.closed_owner_id, d.owner_id) WHERE d.deleted_at IS NULL AND ps.is_won = 1 AND du.team_id = ? AND d.closed_at >= ? AND d.closed_at < ?) AS won_deals_count,
           (SELECT COALESCE(SUM(COALESCE(d.closed_value_bdt, d.value)), '0.00') FROM deals d INNER JOIN pipeline_stages ps ON ps.id = d.stage_id INNER JOIN users du ON du.id = COALESCE(d.closed_owner_id, d.owner_id) WHERE d.deleted_at IS NULL AND ps.is_won = 1 AND du.team_id = ? AND d.closed_at >= ? AND d.closed_at < ?) AS achieved_value
        `,
        [
          t.id,
          startUtc,
          endExclusiveUtc,
          t.id,
          startUtc,
          endExclusiveUtc,
          t.id,
          startUtc,
          endExclusiveUtc,
        ]
      );

      result.push({
        id: t.id,
        name: t.name,
        managerId: t.manager_id || '',
        managerName: t.manager_name || 'Unassigned',
        memberIds: members.map((m) => m.id),
        totalTarget,
        achievedValue: decimalToPresentationNumber(stats?.achieved_value || '0.00'),
        newLeadsCount: Number(stats?.new_leads_count || 0),
        wonDealsCount: Number(stats?.won_deals_count || 0),
        version: Number(t.version),
      });
    }

    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.post('/teams', requireAuth, requireRoles('admin'), async (req, res, next) => {
  try {
    const actor = req.actor!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const managerId = typeof req.body?.managerId === 'string' ? req.body.managerId.trim() : null;

    if (!name) {
      throw AppError.validation('Team name is required.', { name: 'Enter a team name.' });
    }

    const created = await withTransaction(async (conn) => {
      let managerName = 'Unassigned';
      if (managerId) {
        const mgr = await queryOne<any>(conn, `SELECT id, name FROM users WHERE id = ? LIMIT 1`, [
          managerId,
        ]);
        if (!mgr) throw AppError.validation('Manager not found.', { managerId: 'Invalid manager.' });
        managerName = mgr.name;
      }

      const id = `team-${crypto.randomUUID()}`;
      await executeSql(
        conn,
        `INSERT INTO teams (id, name, manager_id, version) VALUES (?, ?, ?, 1)`,
        [id, name, managerId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Team',
        entityId: id,
        entityTitle: name,
        action: 'create',
        newValue: name,
        requestId: req.requestId,
      });

      return {
        id,
        name,
        managerId: managerId || '',
        managerName,
        memberIds: managerId ? [managerId] : [],
        totalTarget: Number(req.body?.totalTarget || 0),
        achievedValue: 0,
        newLeadsCount: 0,
        wonDealsCount: 0,
        version: 1,
      };
    });

    return sendSuccess(res, created, {}, 201);
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.patch('/teams/:id', requireAuth, requireRoles('admin'), async (req, res, next) => {
  try {
    const actor = req.actor!;
    const teamId = String(req.params.id);
    const updated = await withTransaction(async (conn) => {
      const existing = await queryOne<any>(conn, `SELECT * FROM teams WHERE id = ? FOR UPDATE`, [
        teamId,
      ]);
      if (!existing) throw AppError.notFound('Team not found.');

      const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
      const nextManagerId =
        req.body?.managerId !== undefined ? req.body.managerId : existing.manager_id;

      await executeSql(
        conn,
        `UPDATE teams SET name = ?, manager_id = ?, version = version + 1 WHERE id = ?`,
        [nextName, nextManagerId, teamId]
      );

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'Team',
        entityId: teamId,
        entityTitle: nextName,
        action: 'update',
        oldValue: existing.name,
        newValue: nextName,
        requestId: req.requestId,
      });

      return { id: teamId, name: nextName, managerId: nextManagerId, version: existing.version + 1 };
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Historical Monthly Sales Targets (GET /targets?month=YYYY-MM and PUT /targets/:userId/:month)
 */
usersTeamsRouter.get('/targets', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    const month =
      typeof req.query.month === 'string' && isValidMonthKey(req.query.month)
        ? req.query.month
        : dhakaDateKey(new Date()).slice(0, 7);

    const [yearNum, monthNum] = month.split('-').map(Number);
    const endDate = new Date(Date.UTC(yearNum, monthNum, 0)).toISOString().slice(0, 10);
    const { startUtc, endExclusiveUtc } = dhakaDateRangeToUtcBounds(`${month}-01`, endDate);

    const scope = buildOwnerScopeSql(actor, 'u.id');
    const pool = getPool();

    const rows = await queryRows<any>(
      pool,
      `SELECT
         u.id AS user_id,
         u.name AS user_name,
         u.role,
         u.status,
         u.team_id,
         t.name AS team_name,
         COALESCE(mt.target_amount_bdt, '0.00') AS target_amount_bdt,
         COALESCE(mt.version, 1) AS version,
         COALESCE((
           SELECT SUM(COALESCE(d.closed_value_bdt, d.value))
           FROM deals d
           INNER JOIN pipeline_stages ps ON ps.id = d.stage_id
           WHERE d.deleted_at IS NULL
             AND ps.is_won = 1
             AND COALESCE(d.closed_owner_id, d.owner_id) = u.id
             AND d.closed_at >= ? AND d.closed_at < ?
         ), '0.00') AS achieved_amount_bdt
       FROM users u
       INNER JOIN teams t ON t.id = u.team_id
       LEFT JOIN monthly_sales_targets mt ON mt.user_id = u.id AND mt.target_month = ?
       WHERE ${scope.sql} AND u.role != 'admin'
       ORDER BY t.name ASC, u.name ASC`,
      [startUtc, endExclusiveUtc, month, ...scope.params]
    );

    const data = rows.map((r) => {
      const targetNum = decimalToPresentationNumber(r.target_amount_bdt);
      const achievedNum = decimalToPresentationNumber(r.achieved_amount_bdt);
      return {
        userId: r.user_id,
        userName: r.user_name,
        role: r.role,
        status: r.status,
        teamId: r.team_id,
        teamName: r.team_name,
        month,
        targetAmountBdt: normalizeDecimalString(r.target_amount_bdt),
        targetAmountNumber: targetNum,
        achievedAmountBdt: normalizeDecimalString(r.achieved_amount_bdt),
        achievedAmountNumber: achievedNum,
        achievementPercent: targetNum > 0 ? Math.round((achievedNum / targetNum) * 100) : null,
        version: Number(r.version),
      };
    });

    return sendSuccess(res, { month, targets: data });
  } catch (err) {
    next(err);
  }
});

usersTeamsRouter.put('/targets/:userId/:month', requireAuth, async (req, res, next) => {
  try {
    const actor = req.actor!;
    assertRole(actor, ['admin', 'manager'], 'Sales Executives cannot edit monthly sales targets.');

    const userId = String(req.params.userId);
    const month = String(req.params.month);
    if (!isValidMonthKey(month)) {
      throw AppError.validation('Month must be in YYYY-MM format.', {
        month: 'Use YYYY-MM format.',
      });
    }

    if (actor.user.role === 'manager' && !canAccessOwner(actor, userId)) {
      throw AppError.forbidden('Sales Managers can only set targets for members of their own team.');
    }

    const rawAmount = req.body?.targetAmountBdt ?? req.body?.targetAmount ?? req.body?.amount;
    let targetDec: string;
    try {
      targetDec = normalizeDecimalString(rawAmount);
    } catch {
      throw AppError.validation('Enter a valid non-negative BDT target amount.', {
        targetAmountBdt: 'Invalid monetary value.',
      });
    }
    if (targetDec.startsWith('-')) {
      throw AppError.validation('Target amount cannot be negative.', {
        targetAmountBdt: 'Target must be zero or positive.',
      });
    }

    const saved = await withTransaction(async (conn) => {
      const targetUser = await queryOne<any>(
        conn,
        `SELECT id, name, team_id, status FROM users WHERE id = ? LIMIT 1`,
        [userId]
      );
      if (!targetUser) throw AppError.notFound('Salesperson not found.');

      const existing = await queryOne<any>(
        conn,
        `SELECT id, target_amount_bdt, version
         FROM monthly_sales_targets
         WHERE user_id = ? AND target_month = ?
         FOR UPDATE`,
        [userId, month]
      );

      if (
        existing &&
        req.body?.version !== undefined &&
        Number(req.body.version) !== Number(existing.version)
      ) {
        throw AppError.versionConflict(Number(existing.version));
      }

      let nextVersion = 1;
      if (existing) {
        nextVersion = Number(existing.version) + 1;
        await executeSql(
          conn,
          `UPDATE monthly_sales_targets
           SET target_amount_bdt = ?, team_id = ?, set_by_id = ?, version = ?
           WHERE id = ?`,
          [targetDec, targetUser.team_id, actor.user.id, nextVersion, existing.id]
        );
      } else {
        await executeSql(
          conn,
          `INSERT INTO monthly_sales_targets
            (id, user_id, team_id, target_month, target_amount_bdt, set_by_id, version)
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [`tgt-${crypto.randomUUID()}`, userId, targetUser.team_id, month, targetDec, actor.user.id]
        );
      }

      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: actor.user.name,
        entityType: 'MonthlySalesTarget',
        entityId: `${userId}:${month}`,
        entityTitle: `${targetUser.name} (${month})`,
        action: existing ? 'update' : 'create',
        fieldChanged: 'targetAmountBdt',
        oldValue: existing ? String(existing.target_amount_bdt) : '0.00',
        newValue: targetDec,
        requestId: req.requestId,
      });

      return {
        userId,
        userName: targetUser.name,
        teamId: targetUser.team_id,
        month,
        targetAmountBdt: targetDec,
        targetAmountNumber: decimalToPresentationNumber(targetDec),
        version: nextVersion,
      };
    });

    return sendSuccess(res, saved);
  } catch (err) {
    next(err);
  }
});
