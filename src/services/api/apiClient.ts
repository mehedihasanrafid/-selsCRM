/**
 * Centralized SalesDesk CRM HTTP Client & Mode Configuration.
 * Handles base URL, credentials (HttpOnly session cookies + Bearer fallback),
 * CSRF token propagation, request IDs, and structured API error parsing.
 */

export const CRM_DATA_MODE = import.meta.env.VITE_CRM_DATA_MODE === 'demo' ? 'demo' : 'api';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let csrfTokenMemory = '';
export function setCsrfToken(token: string) { csrfTokenMemory = token; }

export function apiEndpoint(path: string) {
  const base = new URL(API_BASE_URL, location.origin);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if ((base.protocol !== 'https:' && !(base.protocol === 'http:' && local)) ||
      base.username || base.password || base.search || base.hash) throw new Error('Invalid SalesDesk API configuration.');
  if (!/^\/(?!\/)/.test(path) || path.includes('\\')) throw new Error('Invalid API path.');
  const prefix = base.pathname.replace(/\/$/, '') + '/';
  const url = new URL(prefix + path.slice(1), base.origin);
  if (url.origin !== base.origin || !url.pathname.startsWith(prefix)) throw new Error('Invalid API path.');
  return url;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly fieldErrors: Record<string, string>;
  public readonly details: Record<string, any>;
  public readonly requestId: string;

  constructor(params: {
    statusCode: number;
    code: string;
    message: string;
    fieldErrors?: Record<string, string>;
    details?: Record<string, any>;
    requestId?: string;
  }) {
    super(params.message);
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.fieldErrors = params.fieldErrors || {};
    this.details = params.details || {};
    this.requestId = params.requestId || '';
    Object.setPrototypeOf(this, ApiClientError.prototype);
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: any;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  } = {}
): Promise<{ data: T; meta: Record<string, any> }> {
  const method = options.method || 'GET';
  const url = apiEndpoint(path);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Request-Id': crypto.randomUUID(),
    ...(options.headers || {}),
  };

  if (csrfTokenMemory && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers['x-csrf-token'] = csrfTokenMemory;
  }
  let bodyPayload: BodyInit | undefined;
  if (options.body !== undefined) {
    if (typeof FormData !== 'undefined' && options.body instanceof FormData) {
      bodyPayload = options.body;
    } else {
      headers['Content-Type'] = 'application/json';
      bodyPayload = JSON.stringify(options.body);
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body: bodyPayload,
    credentials: 'include',
    cache: 'no-store',
    redirect: 'error',
    signal: options.signal,
  });

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && !options.signal?.aborted) {
      window.dispatchEvent(new Event('salesdesk-session-expired'));
    }
    const errObj = json?.error || {};
    throw new ApiClientError({
      statusCode: response.status,
      code: errObj.code || 'API_ERROR',
      message: errObj.message || `Request failed with status ${response.status}`,
      fieldErrors: errObj.fieldErrors || {},
      details: errObj.details || {},
      requestId: json?.requestId || response.headers.get('x-request-id') || '',
    });
  }

  if (!json || !Object.hasOwnProperty.call(json, 'data')) throw new Error('The SalesDesk API returned an invalid response. Check the API configuration.');
  return {
    data: json.data as T,
    meta: json?.meta || {},
  };
}
