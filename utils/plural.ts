const rulesCache = new Map<string, Intl.PluralRules>();

function rulesFor(locale: string): Intl.PluralRules {
  const key = locale || 'pl';
  let rules = rulesCache.get(key);
  if (!rules) {
    rules = new Intl.PluralRules(key);
    rulesCache.set(key, rules);
  }
  return rules;
}

export type PluralForms = {
  one: string;
  few: string;
  many: string;
  other?: string;
};

/**
 * Polish (and other Intl) plural category.
 * 1 usługa, 2–4 usługi, 5+ usług, 12–14 usług, 22 usługi.
 */
export function pluralCategory(count: number, locale = 'pl'): Intl.LDMLPluralRule {
  const value = Number.isFinite(count) ? Math.abs(count) : 0;
  return rulesFor(locale).select(value);
}

export function pluralForm(count: number, forms: PluralForms, locale = 'pl'): string {
  const category = pluralCategory(count, locale);
  if (category === 'one') return forms.one;
  if (category === 'few' || category === 'two') return forms.few;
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
  if (locale !== 'pl') return count === 1 ? 'service' : 'services';
  return pluralForm(count, SERVICE_FORMS, 'pl');
}

export function serviceAccusative(count: number, locale = 'pl'): string {
  if (locale !== 'pl') return count === 1 ? 'service' : 'services';
  return pluralForm(count, SERVICE_ACCUSATIVE_FORMS, 'pl');
}

export function firmWord(count: number, locale = 'pl'): string {
  if (locale !== 'pl') return count === 1 ? 'business' : 'businesses';
  return pluralForm(count, FIRM_FORMS, 'pl');
}

export function placeWord(count: number, locale = 'pl'): string {
  if (locale !== 'pl') return count === 1 ? 'place' : 'places';
  return pluralForm(count, PLACE_FORMS, 'pl');
}
