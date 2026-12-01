export type MoneyQuote = {
  net: string;
  vat: string;
  gross: string;
  currency: string;
};

export type DiscountQuote = {
  code: string;
  type: 'percent' | 'amount';
  value: string;
  description?: string;
  months: number | null;
  forever: boolean;
  extra_trial_days?: number;
  vat_rate_percent?: string;
  regular: MoneyQuote;
  discounted: MoneyQuote;
  after_discount: MoneyQuote | null;
  price_note?: string;
  redeemed_at?: string | null;
};

export type CatalogPrices = {
  monthly_price_amount?: string | number | null;
  monthly_price_vat?: string | number | null;
  monthly_price_gross?: string | number | null;
  currency?: string | null;
  trial_days?: number | null;
};

export function showsDiscountEntry(plan?: string | null): boolean {
  return plan !== 'complimentary';
}

/** Price shown on one location card. A quote never changes another location. */
export function locationCardPrice(input: {
  plan?: string | null;
  name: string;
  regularLabel: string;
  quote?: DiscountQuote | null;
}): { price: string; scope: string | null } {
  if (input.plan === 'complimentary') {
    return { price: 'Plan bezpłatny przyznany przez Sessly', scope: null };
  }
  if (!input.quote) {
    return { price: input.regularLabel, scope: null };
  }
  const view = discountPresentation(input.quote);
  const after = view.after ? ` ${view.after}` : '';
  return {
    price: view.now,
    scope: `Rabat ${input.quote.code} dotyczy tylko lokalizacji „${input.name}”. ${view.duration}${after}`,
  };
}

export function formatMoneyAmount(amount: string | number | null | undefined, currency = 'PLN'): string {
  const numeric = typeof amount === 'number' ? amount : Number(String(amount ?? '').replace(',', '.'));
  if (!Number.isFinite(numeric)) return '—';
  const text = numeric.toFixed(2).replace('.', ',');
  return currency === 'PLN' ? `${text} zł` : `${text} ${currency}`;
}

export function catalogPriceLabel(catalog: CatalogPrices | null | undefined): string | null {
  if (catalog?.monthly_price_amount == null || catalog.monthly_price_amount === '') return null;
  const currency = catalog.currency || 'PLN';
  const net = formatMoneyAmount(catalog.monthly_price_amount, currency);
  if (catalog.monthly_price_gross == null || catalog.monthly_price_gross === '') {
    return `${net} netto / miesiąc`;
  }
  const gross = formatMoneyAmount(catalog.monthly_price_gross, currency);
  const vat = catalog.monthly_price_vat != null && catalog.monthly_price_vat !== ''
    ? `, VAT ${formatMoneyAmount(catalog.monthly_price_vat, currency)}`
    : '';
  return `${net} netto${vat}, ${gross} brutto / miesiąc`;
}

export function discountPresentation(quote: DiscountQuote): {
  now: string;
  duration: string;
  after: string | null;
} {
  const currency = quote.discounted.currency || 'PLN';
  const now = `${formatMoneyAmount(quote.discounted.net, currency)} netto, VAT ${formatMoneyAmount(quote.discounted.vat, currency)}, ${formatMoneyAmount(quote.discounted.gross, currency)} brutto`;
  if (quote.forever || quote.months == null || quote.after_discount == null) {
    return {
      now,
      duration: 'Cena promocyjna zostaje.',
      after: null,
    };
  }
  const afterCurrency = quote.after_discount.currency || currency;
  return {
    now,
    duration: `Obowiązuje przez ${quote.months} mies.`,
    after: `Potem cena regularna: ${formatMoneyAmount(quote.after_discount.net, afterCurrency)} netto, ${formatMoneyAmount(quote.after_discount.gross, afterCurrency)} brutto.`,
  };
}

export function normalizeDiscountCode(code: string): string {
  return code.trim().toUpperCase();
}

export function discountValidateBody(code: string, businessId?: string): { code: string; business_id?: string } {
  const normalized = normalizeDiscountCode(code);
  return businessId ? { code: normalized, business_id: businessId } : { code: normalized };
}

export function discountApplyBody(code: string, businessId: string): { code: string; business_id: string } {
  return { code: normalizeDiscountCode(code), business_id: businessId };
}

export function discountCheckoutBody(
  code: string | undefined,
  urls: { success_url: string; cancel_url: string },
): { code?: string; success_url: string; cancel_url: string } {
  const normalized = code ? normalizeDiscountCode(code) : '';
  return normalized ? { code: normalized, ...urls } : { ...urls };
}

export function isDiscountQuote(value: unknown): value is DiscountQuote {
  if (!value || typeof value !== 'object') return false;
  const quote = value as DiscountQuote;
  return Boolean(quote.discounted?.net && quote.discounted?.gross && quote.code);
}
