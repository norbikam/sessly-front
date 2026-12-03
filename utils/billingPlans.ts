import { formatMoneyAmount } from './discountQuote';

export const BILLING_PLANS = ['monthly', 'semiannual', 'annual'] as const;
export type BillingPlanId = (typeof BILLING_PLANS)[number];

export type CatalogPlan = {
  id: BillingPlanId;
  months: number;
  monthly_net: string;
  monthly_vat: string;
  monthly_gross: string;
  period_net: string;
  period_vat: string;
  period_gross: string;
  currency: string;
  store_product_id: string;
};

export const STORE_PRODUCT_IDS: Record<BillingPlanId, string> = {
  monthly: 'com.sessly.app.location.monthly',
  semiannual: 'com.sessly.app.location.semiannual',
  annual: 'com.sessly.app.location.annual',
};

/** Old monthly product ids still mean the monthly plan. */
export const LEGACY_MONTHLY_PRODUCTS = ['sessly.location.monthly', 'sessly_location_monthly'];

export const PUBLISHED_PLANS: CatalogPlan[] = [
  {
    id: 'monthly',
    months: 1,
    monthly_net: '125.00',
    monthly_vat: '28.75',
    monthly_gross: '153.75',
    period_net: '125.00',
    period_vat: '28.75',
    period_gross: '153.75',
    currency: 'PLN',
    store_product_id: STORE_PRODUCT_IDS.monthly,
  },
  {
    id: 'semiannual',
    months: 6,
    monthly_net: '110.00',
    monthly_vat: '25.30',
    monthly_gross: '135.30',
    period_net: '660.00',
    period_vat: '151.80',
    period_gross: '811.80',
    currency: 'PLN',
    store_product_id: STORE_PRODUCT_IDS.semiannual,
  },
  {
    id: 'annual',
    months: 12,
    monthly_net: '99.00',
    monthly_vat: '22.77',
    monthly_gross: '121.77',
    period_net: '1188.00',
    period_vat: '273.24',
    period_gross: '1461.24',
    currency: 'PLN',
    store_product_id: STORE_PRODUCT_IDS.annual,
  },
];

export function isBillingPlan(value: unknown): value is BillingPlanId {
  return value === 'monthly' || value === 'semiannual' || value === 'annual';
}

export function planTitle(id: BillingPlanId): string {
  if (id === 'semiannual') return '6 miesięcy';
  if (id === 'annual') return '12 miesięcy';
  return 'Miesięcznie';
}

export function planName(id: BillingPlanId): string {
  if (id === 'semiannual') return '6-miesięczny';
  if (id === 'annual') return 'roczny';
  return 'miesięczny';
}

function money(value: string | number | null | undefined): number {
  const numeric = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(numeric) ? numeric : 0;
}

function asPlan(raw: Partial<CatalogPlan> & { id: BillingPlanId }): CatalogPlan {
  const published = PUBLISHED_PLANS.find((item) => item.id === raw.id) || PUBLISHED_PLANS[0];
  return {
    ...published,
    ...raw,
    id: raw.id,
    months: raw.months || published.months,
    currency: raw.currency || 'PLN',
    store_product_id: raw.store_product_id || published.store_product_id,
  };
}

export function plansFromCatalog(catalog: { plans?: Array<Partial<CatalogPlan> & { id?: string }> | null } | null | undefined): CatalogPlan[] {
  const incoming = Array.isArray(catalog?.plans) ? catalog.plans : [];
  const byId = new Map<BillingPlanId, CatalogPlan>();
  for (const item of incoming) {
    if (!isBillingPlan(item?.id)) continue;
    byId.set(item.id, asPlan({ ...item, id: item.id }));
  }
  if (byId.size === 0) return PUBLISHED_PLANS;
  return PUBLISHED_PLANS.map((fallback) => byId.get(fallback.id) || fallback);
}

export type PlanCopy = {
  id: BillingPlanId;
  title: string;
  monthlyNet: string;
  periodGross: string;
  savings: string | null;
};

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) return `${Math.round(rounded)}%`;
  return `${rounded.toFixed(1).replace('.', ',')}%`;
}

export function planCopy(plan: CatalogPlan, plans: CatalogPlan[]): PlanCopy {
  const currency = plan.currency || 'PLN';
  const monthly = plans.find((item) => item.id === 'monthly') || PUBLISHED_PLANS[0];
  const periodWord = plan.months === 1 ? 'za miesiąc' : `za ${plan.months} miesięcy`;
  let savings: string | null = null;
  if (plan.id !== 'monthly' && plan.months > 1) {
    const compared = money(monthly.period_gross) * plan.months;
    const saved = compared - money(plan.period_gross);
    if (saved > 0.004 && compared > 0) {
      savings = `Oszczędzasz ${formatMoneyAmount(saved, currency)} (${formatPercent((saved / compared) * 100)}) wobec planu miesięcznego`;
    }
  }
  return {
    id: plan.id,
    title: planTitle(plan.id),
    monthlyNet: `${formatMoneyAmount(plan.monthly_net, currency)} netto / miesiąc`,
    periodGross: `${formatMoneyAmount(plan.period_gross, currency)} brutto ${periodWord}`,
    savings,
  };
}

export function scheduledPlanMessage(plan: BillingPlanId, periodEndLabel: string): string {
  return `Od ${periodEndLabel} obowiązuje plan ${planName(plan)}.`;
}

export function planChangeMessage(periodEndLabel: string): string {
  return `Ten plan zacznie obowiązywać od ${periodEndLabel}.`;
}

export function storeProductId(plan: BillingPlanId): string {
  return STORE_PRODUCT_IDS[plan];
}

export function equivalentStoreProducts(productId: string | null | undefined): string[] {
  const id = (productId || '').trim();
  if (!id) return [];
  if (id === STORE_PRODUCT_IDS.monthly || LEGACY_MONTHLY_PRODUCTS.includes(id)) {
    return [STORE_PRODUCT_IDS.monthly, ...LEGACY_MONTHLY_PRODUCTS];
  }
  return [id];
}
