import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { getPool, queryOne, executeSql } from '../core/database';
import { AppError } from '../core/errors';
import { sha256Hex } from '../utils/crypto';
import { ActorContext, AuthenticatedUser, buildActorContext, UserRole } from '../policies/scopePolicy';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      actor?: ActorContext;
    }
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  const requestId =
    incoming && /^[a-zA-Z0-9._-]{4,64}$/.test(incoming)
      ? incoming
      : `req-${crypto.randomUUID()}`;
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const cookieToken = req.cookies?.[env.SESSION_COOKIE_NAME];
    const authHeader = req.header('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const rawToken = cookieToken || bearerToken;

    if (!rawToken) {
      throw AppError.unauthenticated();
    }

    const tokenHash = sha256Hex(rawToken);
    const pool = getPool();

    const row = await queryOne<any>(
      pool,
      `SELECT
         s.id AS session_id,
         s.csrf_token,
         s.expires_at,
         s.revoked_at,
         u.id AS user_id,
         u.name,
         u.email,
         u.avatar,
         u.role,
         u.team_id,
         t.name AS team_name,
         u.status,
         u.phone,
         u.designation,
         u.version
       FROM user_sessions s
       INNER JOIN users u ON u.id = s.user_id
       INNER JOIN teams t ON t.id = u.team_id
       WHERE s.token_hash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (!row || row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) {
      throw AppError.unauthenticated('Your session has expired. Please sign in again.');
    }

    if (row.status !== 'active') {
      await executeSql(pool, `UPDATE user_sessions SET revoked_at = NOW(3) WHERE id = ?`, [
        row.session_id,
      ]);
      throw AppError.unauthenticated('Your account has been deactivated.');
    }

    // Enforce CSRF token on cookie-authenticated state-changing requests
    if (cookieToken && STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      const suppliedCsrf = req.header(env.CSRF_HEADER_NAME);
      if (!suppliedCsrf || suppliedCsrf !== row.csrf_token) {
        throw new AppError({
          statusCode: 403,
          code: 'CSRF_INVALID',
          message: 'Invalid or missing CSRF token.',
        });
      }
    }

    const user: AuthenticatedUser = {
      id: row.user_id,
      name: row.name,
      email: row.email,
      avatar: row.avatar || '',
      role: row.role as UserRole,
      teamId: row.team_id,
      teamName: row.team_name,
      status: row.status,
      phone: row.phone || undefined,
      designation: row.designation || undefined,
      version: Number(row.version),
    };

    req.actor = await buildActorContext(
      pool,
      user,
      row.session_id,
      row.csrf_token,
      req.requestId
    );
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.actor) {
      return next(AppError.unauthenticated());
    }
    if (!roles.includes(req.actor.user.role)) {
      return next(
        AppError.forbidden(
          `Access restricted. Required role: ${roles.join(' or ')}.`
        )
      );
    }
    next();
  };
}

/**
 * Lightweight in-memory sliding-window rate limiter keyed by IP + bucket.
 */
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(params: { bucket: string; maxRequests: number; windowMs: number }) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const key = `${params.bucket}:${ip}:${req.actor?.user.id || 'anon'}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + params.windowMs });
      return next();
    }
    if (existing.count >= params.maxRequests) {
      return next(
        new AppError({
          statusCode: 429,
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait before trying again.',
          details: { retryAfterMs: existing.resetAt - now },
        })
      );
    }
    existing.count += 1;
    next();
  };
}

export function clearRateLimitsForTesting() {
  rateBuckets.clear();
}
