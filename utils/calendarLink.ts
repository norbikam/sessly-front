function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function addMinutes(date: string, time: string, minutes: number): { date: string; time: string } {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const stamp = new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0);
  stamp.setMinutes(stamp.getMinutes() + minutes);
  return {
    date: `${stamp.getFullYear()}-${pad(stamp.getMonth() + 1)}-${pad(stamp.getDate())}`,
    time: `${pad(stamp.getHours())}:${pad(stamp.getMinutes())}`,
  };
}

function compact(date: string, time: string): string {
  const [hour, minute] = time.split(':');
  return `${date.replace(/-/g, '')}T${pad(Number(hour || 0))}${pad(Number(minute || 0))}00`;
}

/** Floating wall-clock event. Do not append Z — the salon time is local, not UTC. */
export function googleCalendarUrl(input: {
  title: string;
  date: string;
  time: string;
  minutes: number;
  details?: string;
  location?: string;
}): string {
  const end = addMinutes(input.date, input.time, input.minutes || 60);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${compact(input.date, input.time)}/${compact(end.date, end.time)}`,
  });
  if (input.details) params.set('details', input.details);
  if (input.location) params.set('location', input.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
