export type PluralCategory = 'one' | 'few' | 'many' | 'other';

export type PluralForms = {
  one: string;
  few: string;
  many: string;
  other?: string;
};

/**
 * Plural category without Intl.PluralRules. Hermes on Android does not
 * implement that constructor, and `new Intl.PluralRules` crashes the home screen.
 * Polish: 1 usługa, 2–4 usługi, 5+ usług, 12–14 usług, 22 usługi.
 */
export function pluralCategory(count: number, locale = 'pl'): PluralCategory {
  const value = Number.isFinite(count) ? Math.floor(Math.abs(count)) : 0;
  const lang = (locale || 'pl').toLowerCase();
  if (lang.startsWith('en')) return value === 1 ? 'one' : 'other';
  if (!lang.startsWith('pl')) return value === 1 ? 'one' : 'other';
  if (value === 1) return 'one';
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
  return 'many';
}

export function pluralForm(count: number, forms: PluralForms, locale = 'pl'): string {
  const category = pluralCategory(count, locale);
  if (category === 'one') return forms.one;
  if (category === 'few') return forms.few;
  if (category === 'many') return forms.many;
  return forms.other || forms.many;
}

export function pluralCount(count: number, forms: PluralForms, locale = 'pl'): string {
  return `${count} ${pluralForm(count, forms, locale)}`;
}

/** Nominative: 1 usługa, 2 usługi, 5 usług. */
export const SERVICE_FORMS: PluralForms = {
  one: 'usługa',
  few: 'usługi',
  many: 'usług',
};

/** Accusative after "Umów": 1 usługę, 2 usługi, 5 usług. */
export const SERVICE_ACCUSATIVE_FORMS: PluralForms = {
  one: 'usługę',
  few: 'usługi',
  many: 'usług',
};

export const FIRM_FORMS: PluralForms = {
  one: 'firma',
  few: 'firmy',
  many: 'firm',
};

export const PLACE_FORMS: PluralForms = {
  one: 'miejsce',
  few: 'miejsca',
  many: 'miejsc',
};

export function serviceWord(count: number, locale = 'pl'): string {
  if (locale === 'de') return count === 1 ? 'Leistung' : 'Leistungen';
  if (locale !== 'pl') return count === 1 ? 'service' : 'services';
  return pluralForm(count, SERVICE_FORMS, 'pl');
}

export function serviceAccusative(count: number, locale = 'pl'): string {
  if (locale === 'de') return count === 1 ? 'Leistung' : 'Leistungen';
  if (locale !== 'pl') return count === 1 ? 'service' : 'services';
  return pluralForm(count, SERVICE_ACCUSATIVE_FORMS, 'pl');
}

export function firmWord(count: number, locale = 'pl'): string {
  if (locale === 'de') return 'Unternehmen';
  if (locale !== 'pl') return count === 1 ? 'business' : 'businesses';
  return pluralForm(count, FIRM_FORMS, 'pl');
}

export function placeWord(count: number, locale = 'pl'): string {
  if (locale !== 'pl') return count === 1 ? 'place' : 'places';
  return pluralForm(count, PLACE_FORMS, 'pl');
}
