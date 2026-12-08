import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../../config/env';
import { getPool, executeSql, queryOne, withTransaction } from '../../core/database';
import { AppError, sendSuccess } from '../../core/errors';
import { writeAuditLog } from '../../core/auditOutbox';
import { requireAuth, rateLimit } from '../../middleware/authMiddleware';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../../utils/crypto';
import { isValidBDPhone, normalizeBDPhone } from '../../utils/identity';
import { dhakaDateKey, decimalToPresentationNumber } from '../../utils/datesAndMoney';

export const authRouter = Router();

function setSessionCookie(res: any, rawToken: string) {
  res.cookie(env.SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: env.SESSION_TTL_HOURS * 3600 * 1000,
  });
}

async function formatUserDto(userId: string) {
  const pool = getPool();
  const currentMonth = dhakaDateKey(new Date()).slice(0, 7);
  const row = await queryOne<any>(
    pool,
    `SELECT
       u.id, u.name, u.email, u.avatar, u.role, u.team_id, t.name AS team_name,
       u.status, u.phone, u.designation, u.version,
       COALESCE(mt.target_amount_bdt, '0.00') AS target_this_month
     FROM users u
     INNER JOIN teams t ON t.id = u.team_id
     LEFT JOIN monthly_sales_targets mt
       ON mt.user_id = u.id AND mt.target_month = ?
     WHERE u.id = ?
     LIMIT 1`,
    [currentMonth, userId]
  );

  if (!row) throw AppError.notFound('User not found.');

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar || '',
    role: row.role,
    teamId: row.team_id,
    teamName: row.team_name,
    status: row.status,
    phone: row.phone || undefined,
    designation: row.designation || undefined,
    version: Number(row.version),
    targetThisMonth: decimalToPresentationNumber(row.target_this_month),
    targetThisMonthDecimal: String(row.target_this_month),
  };
}

authRouter.post(
  '/auth/login',
  rateLimit({ bucket: 'auth_login', maxRequests: 25, windowMs: 60_000 }),
  async (req, res, next) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        throw AppError.validation('Email and password are required.', {
          email: !email ? 'Enter your work email.' : '',
          password: !password ? 'Enter your password.' : '',
        });
      }

      const pool = getPool();
      const userRow = await queryOne<any>(
        pool,
        `SELECT id, name, email, password_hash, status, role FROM users WHERE LOWER(email) = ? LIMIT 1`,
        [email]
      );

      if (!userRow) {
        throw AppError.unauthenticated('Invalid email or password.');
      }

      const validPassword = await verifyPassword(password, userRow.password_hash);
      if (!validPassword) {
        throw AppError.unauthenticated('Invalid email or password.');
      }

      if (userRow.status !== 'active') {
        throw AppError.accountDeactivated('This user account has been deactivated.');
      }

      const rawToken = generateOpaqueToken(32);
      const tokenHash = sha256Hex(rawToken);
      const csrfToken = generateOpaqueToken(24);
      const sessionId = `sess-${crypto.randomUUID()}`;
      const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000);

      await withTransaction(async (conn) => {
        const checked = await queryOne<{ password_hash: string; status: string }>(
          conn, 'SELECT password_hash, status FROM users WHERE id = ? FOR UPDATE', [userRow.id]
        );
        if (checked?.status !== 'active' || checked.password_hash !== userRow.password_hash) {
          throw AppError.unauthenticated('Account changed. Sign in again.');
        }
        const existingCookie = req.cookies?.[env.SESSION_COOKIE_NAME];
        if (existingCookie) {
          await executeSql(conn, 'UPDATE user_sessions SET revoked_at = NOW(3) WHERE token_hash = ?', [sha256Hex(existingCookie)]);
        }
        await executeSql(
          conn,
          `INSERT INTO user_sessions (id, user_id, token_hash, csrf_token, ip_address, user_agent, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            sessionId, userRow.id, tokenHash, csrfToken, req.ip || '127.0.0.1',
            (req.header('user-agent') || '').slice(0, 250), expiresAt,
          ]
        );
      });

      setSessionCookie(res, rawToken);
      const userDto = await formatUserDto(userRow.id);

      return sendSuccess(res, {
        user: userDto,
        csrfToken,
        ...(!req.header('origin') ? { sessionToken: rawToken } : {}),
        serverNow: new Date().toISOString(),
        timezone: 'Asia/Dhaka',
        currency: 'BDT',
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/auth/logout', requireAuth, async (req, res, next) => {
  try {
    const pool = getPool();
    await executeSql(
      pool,
      `UPDATE user_sessions SET revoked_at = NOW(3) WHERE id = ?`,
      [req.actor!.sessionId]
    );
    res.clearCookie(env.SESSION_COOKIE_NAME, { path: '/' });
    return sendSuccess(res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/auth/me', requireAuth, async (req, res, next) => {
  try {
    const userDto = await formatUserDto(req.actor!.user.id);
    return sendSuccess(res, {
      user: userDto,
      csrfToken: req.actor!.csrfToken,
      serverNow: new Date().toISOString(),
      timezone: 'Asia/Dhaka',
      currency: 'BDT',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/change-password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 8) {
      throw AppError.validation('New password must be at least 8 characters.', {
        currentPassword: !currentPassword ? 'Current password is required.' : '',
        newPassword: newPassword.length < 8 ? 'New password must be at least 8 characters.' : '',
      });
    }

    const current = await queryOne<{ password_hash: string }>(
      getPool(),
      'SELECT password_hash FROM users WHERE id = ? AND status = ?',
      [req.actor!.user.id, 'active']
    );
    if (!current || !(await verifyPassword(currentPassword, current.password_hash))) {
      throw AppError.validation('Current password is incorrect.', {
        currentPassword: 'Current password is incorrect.',
      });
    }

    const nextHash = await hashPassword(newPassword);
    const rawToken = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000);
    const actor = req.actor!;
    await withTransaction(async (conn) => {
      const user = await queryOne<{ name: string; password_hash: string; status: string }>(
        conn, 'SELECT name, password_hash, status FROM users WHERE id = ? FOR UPDATE', [actor.user.id]
      );
      if (!user || user.status !== 'active' || user.password_hash !== current.password_hash) {
        throw AppError.unauthenticated('Account changed. Sign in again.');
      }
      const session = await queryOne<{ id: string }>(
        conn,
        'SELECT id FROM user_sessions WHERE id = ? AND revoked_at IS NULL AND expires_at > NOW(3) FOR UPDATE',
        [actor.sessionId]
      );
      if (!session) throw AppError.unauthenticated('Session expired. Sign in again.');

      await executeSql(conn, 'UPDATE users SET password_hash = ?, version = version + 1 WHERE id = ?', [nextHash, actor.user.id]);
      await executeSql(conn, 'UPDATE user_sessions SET revoked_at = NOW(3) WHERE user_id = ? AND revoked_at IS NULL', [actor.user.id]);
      await executeSql(
        conn,
        `INSERT INTO user_sessions (id, user_id, token_hash, csrf_token, ip_address, user_agent, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `sess-${crypto.randomUUID()}`, actor.user.id, sha256Hex(rawToken), csrfToken,
          req.ip || '127.0.0.1', (req.header('user-agent') || '').slice(0, 250), expiresAt,
        ]
      );
      await writeAuditLog(conn, {
        actorId: actor.user.id,
        actorName: user.name,
        entityType: 'User',
        entityId: actor.user.id,
        entityTitle: user.name,
        action: 'update',
        fieldChanged: 'password',
        oldValue: '[REDACTED]',
        newValue: '[ROTATED]',
        requestId: req.requestId,
      });
    });
    setSessionCookie(res, rawToken);
    return sendSuccess(res, { updated: true, csrfToken, ...(!req.header('origin') ? { sessionToken: rawToken } : {}) });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    // Reject mass-assignment of role, teamId, status, or targetThisMonth on /profile
    if ('role' in (req.body || {}) || 'teamId' in (req.body || {}) || 'status' in (req.body || {})) {
      throw AppError.forbidden('Cannot modify role, team, or account status through personal profile endpoint.');
    }

    const actor = req.actor!;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : actor.user.name;
    const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : actor.user.phone;
    const designation =
      typeof req.body?.designation === 'string'
        ? req.body.designation.trim()
        : actor.user.designation;

    if (!name) {
      throw AppError.validation('Full name is required.', { name: 'Enter your full name.' });
    }
    if (rawPhone && !isValidBDPhone(rawPhone)) {
      throw AppError.validation('Enter a valid Bangladesh phone number (+880).', {
        phone: 'Enter a valid Bangladesh phone number.',
      });
    }

    const normPhone = rawPhone ? normalizeBDPhone(rawPhone) : null;
    const pool = getPool();
    await executeSql(
      pool,
      `UPDATE users SET name = ?, phone = ?, designation = ?, version = version + 1 WHERE id = ?`,
      [name, normPhone, designation ?? null, actor.user.id]
    );

    await writeAuditLog(pool, {
      actorId: actor.user.id,
      actorName: name,
      entityType: 'User',
      entityId: actor.user.id,
      entityTitle: name,
      action: 'update',
      fieldChanged: 'profile',
      requestId: req.requestId,
    });

    const userDto = await formatUserDto(actor.user.id);
    return sendSuccess(res, userDto);
  } catch (err) {
    next(err);
  }
});
