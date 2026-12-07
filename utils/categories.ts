import type { AppLanguage } from '../i18n/translations';
import { translate } from '../i18n/translations';

const CATEGORY_VALUES = [
  'all',
  'hairdresser',
  'doctor',
  'beauty',
  'spa',
  'aesthetic',
  'massage',
  'fitness',
  'other',
] as const;

export type CategoryValue = (typeof CATEGORY_VALUES)[number];

export {
  HIDDEN_CATEGORIES,
  isHiddenCategory,
  visibleCategories,
} from './categoryVisibility';

function asLanguage(language: string): AppLanguage {
  return language === 'en' || language === 'de' ? language : 'pl';
}

export function categoryLabel(
  value: string | null | undefined,
  language: string,
  fallback?: string,
): string {
  const lang = asLanguage(language);
  if (!value) return translate(lang, 'category.fallback', fallback);
  const key = `category.${value}`;
  const translated = translate(lang, key);
  if (translated !== key) return translated;
  return fallback || value;
}
