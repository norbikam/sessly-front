const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** Number text that still works when Hermes lacks Intl.NumberFormat options. */
export function formatPlNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.NumberFormat === 'function') {
      return value.toLocaleString('pl-PL', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
    }
  } catch {
    /* Older Hermes throws on some NumberFormat options. */
  }
  const rounded = digits > 0 ? value.toFixed(digits) : String(Math.round(value));
  return rounded.replace('.', ',');
}

/** Date text that still works when Hermes lacks Intl.DateTimeFormat options. */
export function formatPlDateTime(value: Date, withTime = true): string {
  if (Number.isNaN(value.getTime())) return '';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return value.toLocaleString('pl-PL', withTime
        ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { day: '2-digit', month: '2-digit', year: 'numeric' });
    }
  } catch {
    /* Older Hermes throws on some DateTimeFormat options. */
  }
  const date = `${pad(value.getDate())}.${pad(value.getMonth() + 1)}.${value.getFullYear()}`;
  if (!withTime) return date;
  return `${date}, ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function formatPlDate(value: Date, options: Intl.DateTimeFormatOptions, fallback: string): string {
  if (Number.isNaN(value.getTime())) return fallback;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return value.toLocaleDateString('pl-PL', options);
    }
  } catch {
    /* Fall through. */
  }
  return fallback;
}

export function formatPlMonthShort(value: Date): string {
  if (Number.isNaN(value.getTime())) return '';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return value.toLocaleString('pl-PL', { month: 'short' });
    }
  } catch {
    /* Fall through to the built-in month list. */
  }
  return MONTHS[value.getMonth()];
}

export function formatPlClock(value: Date): string {
  if (Number.isNaN(value.getTime())) return '--:--';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return value.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    }
  } catch {
    /* Fall through. */
  }
  return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function formatPlDayTime(value: Date): string {
  if (Number.isNaN(value.getTime())) return '';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return value.toLocaleString('pl-PL', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    /* Fall through. */
  }
  return `${value.getDate()} ${MONTHS[value.getMonth()]}, ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}
