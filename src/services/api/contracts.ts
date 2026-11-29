/** Transport-neutral response envelope, shared by browser fixtures and the HTTP adapter. */
export interface ApiResponse<T> { data: T; meta: { requestId?: string; page?: number; pageSize?: number; total?: number; totalPages?: number; [key: string]: unknown } }
export type MaybePromise<T> = T | Promise<T>;
