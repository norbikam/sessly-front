export const DEFAULT_LOCATION_PRICE_NET_PLN = 125;
export const DEFAULT_TRIAL_DAYS = 90;
export const VAT_RATE = 0.23;

export function grossFromNet(net: number, vatRate = VAT_RATE): number {
  if (!Number.isFinite(net)) return 0;
  return Math.round(net * (1 + vatRate) * 100) / 100;
}

export function formatPln(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const text = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2).replace('.', ',');
  return `${text} zł`;
}

export function subscriptionPriceLabel(netAmount: number, currency = 'PLN'): string {
  const net = Number(netAmount);
  if (!Number.isFinite(net)) {
    return subscriptionPriceLabel(DEFAULT_LOCATION_PRICE_NET_PLN, currency);
  }
  if (currency !== 'PLN') {
    return `${net} ${currency} netto / miesiąc`;
  }
  const gross = grossFromNet(net);
  return `${formatPln(net)} netto / miesiąc (${formatPln(gross)} brutto)`;
}

export type SubscriptionSnapshot = {
  status?: string | null;
  access_allowed?: boolean | null;
  current_period_end?: string | null;
  plan?: string | null;
};

export type SubscriptionKind =
  | 'trial'
  | 'active'
  | 'cancelled_in_period'
  | 'past_due'
  | 'expired'
  | 'complimentary';

export function classifySubscription(
  sub: SubscriptionSnapshot,
  now = new Date(),
): { kind: SubscriptionKind; needsPay: boolean; detail: string } {
  if (sub.plan === 'complimentary') {
    return { kind: 'complimentary', needsPay: false, detail: 'Bez opłat.' };
  }
  const periodEnd = sub.current_period_end ? new Date(sub.current_period_end) : null;
  const inPeriod = Boolean(periodEnd && !Number.isNaN(periodEnd.getTime()) && periodEnd.getTime() > now.getTime());
  const status = sub.status || '';

  if (status === 'trialing') {
    return {
      kind: 'trial',
      needsPay: false,
      detail: 'Okres próbny. Dostęp jest włączony do końca trialu.',
    };
  }
  if (status === 'cancelled' && (sub.access_allowed || inPeriod)) {
    return {
      kind: 'cancelled_in_period',
      needsPay: false,
      detail: inPeriod
        ? `Anulowana. Dostęp działa do ${periodEnd!.toLocaleDateString('pl-PL')}.`
        : 'Anulowana, dostęp nadal przyznany.',
    };
  }
  if (status === 'past_due') {
    return { kind: 'past_due', needsPay: true, detail: 'Płatność zalega. Odnów subskrypcję, żeby lokal został widoczny.' };
  }
  if (status === 'expired' || sub.access_allowed === false) {
    return { kind: 'expired', needsPay: true, detail: 'Subskrypcja wygasła. Klienci nie zobaczą tego miejsca.' };
  }
  if (status === 'active' || sub.access_allowed) {
    return { kind: 'active', needsPay: false, detail: 'Subskrypcja aktywna.' };
  }
  return { kind: 'expired', needsPay: true, detail: 'Brak aktywnego dostępu.' };
}
