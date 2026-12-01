export type PageSlice<T> = {
  items: T[];
  next: string | null;
};

export function pageFromPayload<T>(data: unknown): PageSlice<T> {
  if (Array.isArray(data)) return { items: data as T[], next: null };
  if (data && typeof data === 'object') {
    const object = data as { results?: unknown; data?: unknown; next?: unknown };
    const items = Array.isArray(object.results)
      ? (object.results as T[])
      : Array.isArray(object.data)
        ? (object.data as T[])
        : [];
    const next = typeof object.next === 'string' && object.next.length > 0 ? object.next : null;
    return { items, next };
  }
  return { items: [], next: null };
}

export async function collectPages<T>(
  load: (url: string | null, isFirst: boolean) => Promise<PageSlice<T>>,
  maxPages = 20,
): Promise<T[]> {
  const all: T[] = [];
  let next: string | null = null;
  let first = true;
  for (let page = 0; page < maxPages; page += 1) {
    const slice = await load(next, first);
    all.push(...slice.items);
    first = false;
    if (!slice.next || slice.next === next) break;
    next = slice.next;
  }
  return all;
}
