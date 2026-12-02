/**
 * Refresh-token rotation. The API blacklists the refresh token it just
 * accepted and returns a new one. Parallel 401s must share one request.
 */

export type RefreshFailure = 'logout' | 'keep-session';

/** 401/400 means the refresh token is dead. Network errors keep the session. */
export function refreshFailureAction(status: number | undefined): RefreshFailure {
  if (status === 401 || status === 400) return 'logout';
  return 'keep-session';
}

/** Prefer the rotated refresh. Keep the previous one only when the API omits it. */
export function nextRefreshToken(previous: string, incoming: unknown): string {
  if (typeof incoming === 'string' && incoming.trim()) return incoming.trim();
  return previous;
}

export function readTokenPair(body: unknown): { access: string; refresh: unknown } | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as { access?: unknown; refresh?: unknown; data?: unknown };
  const nested = record.data && typeof record.data === 'object'
    ? record.data as { access?: unknown; refresh?: unknown }
    : null;
  const source = typeof record.access === 'string' ? record : nested;
  if (!source || typeof source.access !== 'string' || !source.access) return null;
  return { access: source.access, refresh: source.refresh };
}

/** One in-flight refresh shared by every caller until it settles. */
export function createRefreshGate<T>() {
  let pending: Promise<T> | null = null;
  return function run(task: () => Promise<T>): Promise<T> {
    if (!pending) {
      pending = task().finally(() => {
        pending = null;
      });
    }
    return pending;
  };
}
