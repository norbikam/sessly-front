const TIME_ZONE = 'Europe/Warsaw';

function parts(date: Date, options: Intl.DateTimeFormatOptions): Record<string, string> {
  const map: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...options }).formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return map;
}

/** Calendar date in Europe/Warsaw as YYYY-MM-DD. Not UTC. */
export function warsawDateIso(date = new Date()): string {
  const part = parts(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${part.year}-${part.month}-${part.day}`;
}

export function warsawHour(date = new Date()): number {
  return Number(parts(date, { hour: '2-digit', hourCycle: 'h23' }).hour || '0');
}

/** Before 18:00 Warsaw: Dzień dobry. From 18:00: Dobry wieczór. */
export function polishGreeting(date = new Date()): string {
  return warsawHour(date) < 18 ? 'Dzień dobry' : 'Dobry wieczór';
}
