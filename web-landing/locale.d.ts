export const LANGUAGE_KEY: string;
export const CURRENCY_KEY: string;
export const LOCALE_EVENT: string;

export type AppLanguageCode = 'pl' | 'en' | 'de';
export type AppCurrencyCode = 'PLN' | 'EUR';

export type WebLocale = {
  language: AppLanguageCode;
  currency: AppCurrencyCode;
};

export function normalizeLanguage(value: unknown): AppLanguageCode | null;
export function normalizeCurrency(value: unknown): AppCurrencyCode | null;
export function readWebLocale(storage?: Pick<Storage, 'getItem'> | null): WebLocale;
export function writeWebLocale(
  patch: { language?: string; currency?: string },
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): WebLocale;
export function resolveLocale(input?: {
  localLanguage?: string;
  localCurrency?: string;
  serverLanguage?: string | null;
  serverCurrency?: string | null;
  pending?: boolean;
}): WebLocale;
export function applyDocumentLanguage(language: string): void;
export function finishLocalePaint(): void;
export function localeSummary(language: string, currency: string): string;
export function copy(language: string, key: string, vars?: Record<string, string | number>): string;
export function categoryName(language: string, value: string | null | undefined, fallback?: string): string;
export function countPhrase(language: string, count: number, kind: string): string;
export function applyDomLocale(root: ParentNode, language: string): void;
