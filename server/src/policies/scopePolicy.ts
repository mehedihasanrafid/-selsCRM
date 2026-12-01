import { DbExecutor, queryRows } from '../core/database';
import { AppError } from '../core/errors';

export type UserRole = 'admin' | 'manager' | 'executive';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  teamId: string;
  teamName: string;
  status: 'active' | 'deactivated';
  phone?: string;
  designation?: string;
  version: number;
}

export interface ActorContext {
  user: AuthenticatedUser;
  sessionId: string;
  csrfToken: string;
  requestId: string;
  /**
   * For executive: [user.id]
   * For manager: all user IDs belonging to the manager's team (plus self)
   * For admin: null (means unrestricted across all users)
   */
  allowedOwnerIds: string[] | null;
  /**
   * Active user IDs that this caller is allowed to assign or reassign work to.
   */
  assignableOwnerIds: string[];
}

export async function buildActorContext(
  executor: DbExecutor,
  user: AuthenticatedUser,
  sessionId: string,
  csrfToken: string,
  requestId: string
): Promise<ActorContext> {
  if (user.status !== 'active') {
    throw AppError.unauthenticated('This user account has been deactivated.');
  }

  if (user.role === 'admin') {
    const activeUsers = await queryRows<{ id: string }>(
      executor,
      `SELECT id FROM users WHERE status = 'active'`
    );
    return {
      user,
      sessionId,
      csrfToken,
      requestId,
      allowedOwnerIds: null,
      assignableOwnerIds: activeUsers.map((u) => u.id),
    };
  }

  if (user.role === 'manager') {
    // Members of the team managed by this manager or the manager's assigned team
    const teamMembers = await queryRows<{ id: string; status: string }>(
      executor,
      `SELECT u.id, u.status
       FROM users u
       LEFT JOIN teams t ON t.id = u.team_id
       WHERE u.team_id = ? OR t.manager_id = ?`,
      [user.teamId, user.id]
    );
    const memberIds = Array.from(new Set([user.id, ...teamMembers.map((m) => m.id)]));
    const activeMemberIds = Array.from(
      new Set([
        user.id,
        ...teamMembers.filter((m) => m.status === 'active').map((m) => m.id),
      ])
    );
    return {
      user,
      sessionId,
      csrfToken,
      requestId,
      allowedOwnerIds: memberIds,
      assignableOwnerIds: activeMemberIds,
    };
  }

  // Sales Executive: strictly own records
  return {
    user,
    sessionId,
    csrfToken,
    requestId,
    allowedOwnerIds: [user.id],
    assignableOwnerIds: [user.id],
  };
}

export function canAccessOwner(actor: ActorContext, ownerId?: string | null): boolean {
  if (!ownerId) return false;
  if (actor.user.role === 'admin' || actor.allowedOwnerIds === null) return true;
  return actor.allowedOwnerIds.includes(ownerId);
}

export function assertCanAccessOwner(
  actor: ActorContext,
  ownerId?: string | null,
  notFoundMessage = 'The requested record does not exist or is not accessible.'
): void {
  if (!canAccessOwner(actor, ownerId)) {
    // Non-disclosing 404 for inaccessible object IDs
    throw AppError.notFound(notFoundMessage);
  }
}

export function assertCanAssignOwner(actor: ActorContext, targetOwnerId: string): void {
  if (!actor.assignableOwnerIds.includes(targetOwnerId)) {
    if (actor.user.role === 'executive') {
      throw AppError.forbidden('Sales Executives can only assign records to themselves.');
    }
    if (actor.user.role === 'manager') {
      throw AppError.forbidden(
        'Sales Managers can only assign or reassign records to active members of their own team.'
      );
    }
    throw AppError.validation('Choose an active assignee.', {
      ownerId: 'Selected user is not an active assignee.',
    });
  }
}

export function assertRole(actor: ActorContext, allowedRoles: UserRole[], message?: string): void {
  if (!allowedRoles.includes(actor.user.role)) {
    throw AppError.forbidden(
      message || `This operation requires one of the following roles: ${allowedRoles.join(', ')}.`
    );
  }
}

/**
 * Generates a parameterized SQL snippet for filtering a query by owner/assignee scope.
 * Example: buildOwnerScopeSql(actor, 'l.owner_id') -> { sql: 'l.owner_id IN (?, ?)', params: ['u-1', 'u-2'] }
 */
export function buildOwnerScopeSql(
  actor: ActorContext,
  columnExpr: string
): { sql: string; params: any[] } {
  if (actor.user.role === 'admin' || actor.allowedOwnerIds === null) {
    return { sql: '1=1', params: [] };
  }
  const ids = actor.allowedOwnerIds.length > 0 ? actor.allowedOwnerIds : ['__NONE__'];
  const placeholders = ids.map(() => '?').join(', ');
  return {
    sql: `${columnExpr} IN (${placeholders})`,
    params: [...ids],
  };
}

/** Authorize a work item and its current parent, including after reassignment or soft deletion. */
export function buildParentScopeSql(actor: ActorContext, alias: 't' | 'm' | 'a' | 'n') {
  const scope = buildOwnerScopeSql(actor, 'p.owner_id');
  const parents = [['lead', 'leads'], ['deal', 'deals'], ['contact', 'contacts'], ['company', 'companies']];
  const clauses = parents.map(([type, table]) =>
    `(${alias}.entity_type = '${type}' AND EXISTS (SELECT 1 FROM ${table} p
       WHERE p.id = ${alias}.entity_id AND p.deleted_at IS NULL AND ${scope.sql}))`
  );
  if (alias === 't' || alias === 'm') clauses.push(`(${alias}.entity_type IS NULL AND ${alias}.entity_id IS NULL)`);
  return { sql: `(${clauses.join(' OR ')})`, params: parents.flatMap(() => scope.params) };
}

export function buildWorkScopeSql(actor: ActorContext, alias: 't' | 'm') {
  const owner = buildOwnerScopeSql(actor, alias === 't' ? 't.assignee_id' : 'm.owner_id');
  const parent = buildParentScopeSql(actor, alias);
  return { sql: `(${owner.sql} AND ${parent.sql})`, params: [...owner.params, ...parent.params] };
}

export function notificationScopeSql(actor: ActorContext) {
  const record = buildParentScopeSql(actor, 'n');
  const task = buildWorkScopeSql(actor, 't');
  return { sql: `(n.recipient_id = ? AND (
    ${record.sql} OR (n.entity_type = 'task' AND EXISTS (
      SELECT 1 FROM tasks t WHERE t.id = n.entity_id AND ${task.sql}))
    OR (n.entity_id IS NULL AND (n.link IS NULL OR n.link IN ('/leads','/my-day','/notifications')))))`,
    params: [actor.user.id, ...record.params, ...task.params] };
}
