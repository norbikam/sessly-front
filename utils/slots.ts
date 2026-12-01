export function parseSlotTimes(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  if (typeof raw[0] === 'string') return raw.filter((item): item is string => typeof item === 'string');
  return raw
    .map((item) => (item && typeof item === 'object' && 'time' in item ? (item as { time?: unknown }).time : null))
    .filter((item): item is string => typeof item === 'string' && item.length > 0);
}

export function isCurrentAvailabilityRequest(requestId: number, latestId: number): boolean {
  return requestId === latestId;
}
