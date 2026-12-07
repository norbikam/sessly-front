import type { AppLanguage } from '../i18n/translations';

type LocalizedEntity = {
  name?: string;
  localized_name?: string;
  description?: string;
  localized_description?: string;
  name_i18n?: Record<string, string>;
  description_i18n?: Record<string, string>;
  promotion_title?: string;
  localized_promotion_title?: string;
  promotion_title_i18n?: Record<string, string>;
  promotion_description?: string;
  localized_promotion_description?: string;
  promotion_description_i18n?: Record<string, string>;
  caption?: string;
  localized_caption?: string;
  caption_i18n?: Record<string, string>;
  category_label?: string;
};

function asLanguage(language: string): AppLanguage {
  return language === 'en' || language === 'de' ? language : 'pl';
}

function fromMap(map: Record<string, string> | undefined, language: string, fallback = '') {
  const lang = asLanguage(language);
  if (!map) return fallback;
  return map[lang] || (lang !== 'pl' ? map.en : '') || map.pl || fallback;
}

/** Dictionary entry for the active language wins over the fetch-time localized_* field. */
function pickLocalized(
  map: Record<string, string> | undefined,
  localized: string | undefined,
  base: string | undefined,
  language: string,
) {
  const lang = asLanguage(language);
  if (map?.[lang]) return map[lang];
  if (lang !== 'pl' && map?.en) return map.en;
  return localized || fromMap(map, language, base || '');
}

export function localizedName(entity: LocalizedEntity | null | undefined, language: string) {
  if (!entity) return '';
  return pickLocalized(entity.name_i18n, entity.localized_name, entity.name, language);
}

export function localizedDescription(entity: LocalizedEntity | null | undefined, language: string) {
  if (!entity) return '';
  return pickLocalized(entity.description_i18n, entity.localized_description, entity.description, language);
}

export function localizedPromotionTitle(entity: LocalizedEntity | null | undefined, language: AppLanguage) {
  if (!entity) return '';
  return pickLocalized(entity.promotion_title_i18n, entity.localized_promotion_title, entity.promotion_title, language);
}

export function localizedPromotionDescription(entity: LocalizedEntity | null | undefined, language: AppLanguage) {
  if (!entity) return '';
  return pickLocalized(entity.promotion_description_i18n, entity.localized_promotion_description, entity.promotion_description, language);
}

export function localizedCaption(entity: LocalizedEntity | null | undefined, language: AppLanguage) {
  if (!entity) return '';
  return pickLocalized(entity.caption_i18n, entity.localized_caption, entity.caption, language);
}
