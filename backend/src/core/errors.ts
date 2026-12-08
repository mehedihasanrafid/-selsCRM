import { Response } from 'express';

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'ACCOUNT_DEACTIVATED'
  | 'STAGE_IN_USE'
  | 'CSRF_INVALID'
  | 'NOT_FOUND'
  | 'VERSION_CONFLICT'
  | 'DUPLICATE_IDENTITY'
  | 'AMBIGUOUS_IDENTITY'
  | 'DUPLICATE_POLICY_CONFLICT'
  | 'DEPENDENCY_CONFLICT'
  | 'RESTORE_WINDOW_EXPIRED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors: Record<string, string>;
  public readonly details: Record<string, any>;

  constructor(params: {
    statusCode: number;
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string>;
    details?: Record<string, any>;
  }) {
    super(params.message);
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.fieldErrors = params.fieldErrors || {};
    this.details = params.details || {};
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, fieldErrors?: Record<string, string>, details?: Record<string, any>) {
    return new AppError({ statusCode: 400, code: 'BAD_REQUEST', message, fieldErrors, details });
  }

  static unauthenticated(message = 'Authentication required. Please sign in.') {
    return new AppError({ statusCode: 401, code: 'UNAUTHENTICATED', message });
  }

  static forbidden(message = 'Your role does not have permission to perform this operation.') {
    return new AppError({ statusCode: 403, code: 'FORBIDDEN', message });
  }

  static accountDeactivated(message = 'This user account has been deactivated.') {
    return new AppError({ statusCode: 403, code: 'ACCOUNT_DEACTIVATED', message });
  }

  static stageInUse(message = 'Cannot delete in-use pipeline stage without migrateToStageId.', details?: Record<string, any>) {
    return new AppError({ statusCode: 409, code: 'STAGE_IN_USE', message, details });
  }

  static notFound(message = 'The requested record does not exist or is not accessible.') {
    return new AppError({ statusCode: 404, code: 'NOT_FOUND', message });
  }

  static versionConflict(currentVersion?: number, message = 'This record changed. Reload before saving.') {
    return new AppError({
      statusCode: 409,
      code: 'VERSION_CONFLICT',
      message,
      details: currentVersion !== undefined ? { currentVersion } : {},
    });
  }

  static validation(
    message = 'Please correct the highlighted validation errors.',
    fieldErrors: Record<string, string> = {},
    details: Record<string, any> = {}
  ) {
    return new AppError({
      statusCode: 422,
      code: 'VALIDATION_ERROR',
      message,
      fieldErrors,
      details,
    });
  }
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  meta: Record<string, any> = {},
  statusCode = 200
) {
  const requestId = (res.req as any)?.requestId || 'req-unknown';
  return res.status(statusCode).json({
    data,
    meta: {
      ...meta,
      requestId,
    },
  });
}

export function sendList<T>(
  res: Response,
  data: T[],
  pagination: { page: number; pageSize: number; total: number; extraMeta?: Record<string, any> }
) {
  const requestId = (res.req as any)?.requestId || 'req-unknown';
  const totalPages = pagination.pageSize > 0 ? Math.ceil(pagination.total / pagination.pageSize) : 0;
  return res.status(200).json({
    data,
    meta: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      total: pagination.total,
      totalPages,
      ...(pagination.extraMeta || {}),
      requestId,
    },
  });
}
