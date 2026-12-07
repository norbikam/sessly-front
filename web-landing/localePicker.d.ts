export function localeTriggerHtml(
  language: string,
  currency: string,
  options?: { testId?: string },
): string;

export function localeMenuHtml(language: string, currency: string, className: string): string;

export function setLocaleActions(actions?: {
  onLocale?: (patch: { language?: string; currency?: string }) => void;
}): void;

export function openLocalePicker(): void;
export function closeLocalePicker(): void;
export function installLocalePicker(): void;
