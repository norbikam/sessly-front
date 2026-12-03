export function getApiErrorPayload(error: unknown): {
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
} {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data == null) {
    const raw = (error as { message?: string })?.message;
    const code = (error as { code?: string })?.code;
    if (code === 'ECONNABORTED' || /timeout/i.test(String(raw || ''))) {
      return { message: 'Przesyłanie trwa zbyt długo. Sprawdź łącze albo spróbuj mniejszego zdjęcia.' };
    }
    if (code === 'ERR_NETWORK' || raw === 'Network Error' || /network error/i.test(String(raw || ''))) {
      return { message: 'Brak połączenia z serwerem. Sprawdź łącze i spróbuj ponownie.' };
    }
    return { message: raw, code };
  }

  if (typeof data === 'string') {
    if (data.includes('<!doctype') || data.includes('<html')) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      return {
        message: status
          ? `Serwer zwrócił błąd ${status}. Spróbuj ponownie za chwilę.`
          : 'Serwer zwrócił nieoczekiwany błąd. Spróbuj ponownie.',
      };
    }
    return { message: data.slice(0, 280) };
  }

  if (typeof data === 'object' && data) {
    const record = data as Record<string, unknown>;
    if (typeof record.error === 'object' && record.error) {
      const nested = record.error as { message?: string; code?: string; details?: Record<string, unknown> };
      return {
        message: nested.message,
        code: nested.code,
        details: nested.details,
      };
    }
    if (typeof record.detail === 'string') return { message: record.detail };
    if (typeof record.message === 'string') return { message: record.message };

    const fieldMessage = firstFieldMessage(record);
    if (fieldMessage) return { message: fieldMessage };
  }

  return {};
}

function firstFieldMessage(record: Record<string, unknown>): string | undefined {
  for (const [key, value] of Object.entries(record)) {
    if (key === 'error' || key === 'detail' || key === 'message') continue;
    if (Array.isArray(value) && value.length > 0) return `${key}: ${String(value[0])}`;
    if (typeof value === 'string' && value) return `${key}: ${value}`;
  }
  return undefined;
}

export function formatApiError(error: unknown, fallback = 'Sprawdź połączenie z serwerem.'): string {
  const payload = getApiErrorPayload(error);
  if (payload.details) {
    const first = Object.values(payload.details)[0];
    if (typeof first === 'string') return first;
    if (Array.isArray(first) && first[0]) return String(first[0]);
  }
  if (payload.message && !/^network error$/i.test(payload.message)) return payload.message;
  return fallback;
}
