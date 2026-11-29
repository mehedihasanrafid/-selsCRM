/**
 * Centralized SalesDesk CRM HTTP Client & Mode Configuration.
 * Handles base URL, credentials (HttpOnly session cookies + Bearer fallback),
 * CSRF token propagation, request IDs, and structured API error parsing.
 */

const rawMode = (import.meta as any).env?.VITE_CRM_DATA_MODE;
const isProd = Boolean((import.meta as any).env?.PROD);

export const CRM_DATA_MODE: 'api' | 'demo' =
  rawMode === 'api' ? 'api' : rawMode === 'demo' ? 'demo' : isProd ? 'api' : 'demo';

export const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL || '/api/v1';

let csrfTokenMemory = '';
let sessionTokenMemory = '';

export function setAuthTokens(params: { csrfToken?: string; sessionToken?: string }) {
  if (params.csrfToken !== undefined) csrfTokenMemory = params.csrfToken;
  if (params.sessionToken !== undefined) sessionTokenMemory = params.sessionToken;
}

export function clearAuthTokens() {
  csrfTokenMemory = '';
  sessionTokenMemory = '';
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
  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (csrfTokenMemory && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers['x-csrf-token'] = csrfTokenMemory;
  }
  if (sessionTokenMemory) {
    headers['Authorization'] = `Bearer ${sessionTokenMemory}`;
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
    signal: options.signal,
  });

  const json = await response.json().catch(() => null);

  if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('salesdesk:session-expired'));
  if (!response.ok) {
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

  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) throw new Error('The server returned an invalid response.');
  return {
    data: json.data as T,
    meta: json?.meta || {},
  };
}

/** Authorized file downloads use the same origin/credentials as JSON requests. */
export async function downloadApiFile(path: string, fileName: string) {
  const normalized = path.replace(/^\/api\/v1/, '');
  const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/${normalized.replace(/^\//, '')}`, {credentials:'include',headers:sessionTokenMemory ? {Authorization:`Bearer ${sessionTokenMemory}`} : {}});
  if (!response.ok) throw new Error('This download is unavailable. Refresh your session and try again.');
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');link.href=url;link.download=fileName;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
