import { useEffect, useState } from 'react';
import { apiRequest, ApiClientError } from '../../services/api/apiClient';

export function errorMessage(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.statusCode === 403)
      return 'Your account does not have permission for this action.';
    if (error.statusCode === 404)
      return 'This record is unavailable in your current scope.';
    if (error.code === 'VERSION_CONFLICT')
      return 'Someone updated this record. Reload the page before saving again.';
    return [error.message, ...Object.values(error.fieldErrors)]
      .filter(Boolean)
      .join(' ');
  }
  return error instanceof TypeError
    ? 'Could not reach SalesDesk. Check your connection and try again.'
    : error instanceof Error
      ? error.message
      : 'SalesDesk could not complete the request.';
}

type Result<T> = { data: T; meta: Record<string, number> };
export function useResource<T>(path: string, revision = 0) {
  const key = revision + ':' + path;
  const [state, set] = useState<{
    key: string;
    result?: Result<T>;
    error?: string;
  }>({ key: '' });
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<T>(path, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) set({ key, result });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          set({ key, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [key, path]);
  return state.key === key ? state : { key };
}

export function LoadState({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="problem">
      {error} <button onClick={() => location.reload()}>Retry</button>
    </p>
  ) : (
    <p role="status">Loading…</p>
  );
}
