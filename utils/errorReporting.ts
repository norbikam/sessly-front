type ParsedDsn = {
  publicKey: string;
  host: string;
  projectId: string;
};

function parseDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/\//g, '');
    if (!url.username || !url.host || !projectId) return null;
    return { publicKey: url.username, host: url.host, projectId };
  } catch {
    return null;
  }
}

function sentryEnvelope(dsn: string, error: unknown): { url: string; body: string; key: string } | null {
  const parsed = parseDsn(dsn);
  if (!parsed) return null;
  const eventId = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const message = error instanceof Error ? error.message : String(error ?? 'Unknown error');
  const name = error instanceof Error ? error.name : 'Error';
  const stack = error instanceof Error ? error.stack : undefined;
  const header = JSON.stringify({ event_id: eventId, dsn, sent_at: new Date().toISOString() });
  const item = JSON.stringify({ type: 'event' });
  const payload = JSON.stringify({
    event_id: eventId,
    platform: 'javascript',
    message,
    exception: {
      values: [{ type: name, value: message, stacktrace: stack ? { frames: [] } : undefined }],
    },
  });
  return {
    url: `https://${parsed.host}/api/${parsed.projectId}/envelope/`,
    key: parsed.publicKey,
    body: `${header}\n${item}\n${payload}`,
  };
}

export function reportError(error: unknown): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  const envelope = sentryEnvelope(dsn, error);
  if (!envelope || typeof fetch === 'undefined') return;
  void fetch(envelope.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-sentry-envelope',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${envelope.key}, sentry_client=sessly-front/1.0`,
    },
    body: envelope.body,
  }).catch(() => undefined);
}

export function initErrorReporting(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn || typeof globalThis === 'undefined') return;
  const target = globalThis as {
    addEventListener?: (type: string, listener: (event: { error?: unknown; reason?: unknown }) => void) => void;
  };
  target.addEventListener?.('error', (event) => reportError(event.error));
  target.addEventListener?.('unhandledrejection', (event) => reportError(event.reason));
}
