/**
 * Web navigation decision after a hard load.
 * The session must be read before any redirect. An inner URL is never
 * sent to the public marketplace, including when the HTML is the shared
 * app shell (the browser path is the source of truth).
 */

export type WebEntryDecision = 'wait' | 'stay' | 'home' | 'marketplace';

export function normalizeWebPath(pathname: string): string {
  const path = pathname.split('?')[0].split('#')[0].trim();
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

export function decideWebEntry(input: {
  isLoading: boolean;
  isLoggedIn: boolean;
  pathname: string;
}): WebEntryDecision {
  if (input.isLoading) return 'wait';
  const path = normalizeWebPath(input.pathname);
  if (path !== '/' && path !== '/index') return 'stay';
  return input.isLoggedIn ? 'home' : 'marketplace';
}
