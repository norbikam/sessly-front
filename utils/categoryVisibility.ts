/**
 * Categories left out of every user-facing list.
 * Match the stored key or slug, not the display name.
 * `doctor` is the API key and slug; `lekarz` covers a Polish slug or query.
 * Clear this array to show them again. Category data and the API stay unchanged.
 * Re-exported from utils/categories.ts. The landing build imports this file directly.
 */
export const HIDDEN_CATEGORIES = ['doctor', 'lekarz'] as const;

const HIDDEN_CATEGORY_KEYS = new Set<string>(
  HIDDEN_CATEGORIES.map((item) => item.toLowerCase()),
);

function categoryKeys(item: unknown): string[] {
  if (typeof item === 'string') return [item];
  if (!item || typeof item !== 'object') return [];
  const record = item as { slug?: unknown; value?: unknown; key?: unknown };
  return [record.slug, record.value, record.key].filter(
    (value): value is string => typeof value === 'string' && value.trim() !== '',
  );
}

export function isHiddenCategory(item: unknown): boolean {
  return categoryKeys(item).some((value) => HIDDEN_CATEGORY_KEYS.has(value.trim().toLowerCase()));
}

export function visibleCategories<T>(categories: readonly T[] | null | undefined): T[] {
  if (!categories?.length) return [];
  return categories.filter((item) => !isHiddenCategory(item));
}
