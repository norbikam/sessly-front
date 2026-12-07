export type HeaderUser = {
  first_name?: string;
  username?: string;
  role?: string;
  avatar_url?: string | null;
};

export type HeaderState = {
  pathname: string;
  user: HeaderUser | null;
  loading?: boolean;
  unread?: number;
  language?: 'pl' | 'en' | 'de';
  currency?: 'PLN' | 'EUR';
};

export function headerHtml(state: HeaderState): string;

export function isSpaPath(href: string): boolean;

export function closeSesslyMenu(root?: HTMLElement | null): void;

export function bindSesslyHeader(
  root: HTMLElement,
  actions?: {
    onSignOut?: () => void;
    onNavigate?: (href: string) => void;
    onLocale?: (patch: { language?: string; currency?: string }) => void;
  },
): () => void;
