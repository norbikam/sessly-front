export type AppCurrency = 'PLN' | 'EUR';

export const SUPPORTED_CURRENCIES: AppCurrency[] = ['PLN', 'EUR'];

export const PRICE_ON_REQUEST = 'Cena ustalana indywidualnie';

type Priced = {
  price_amount?: number | string | null;
  price_amount_eur?: number | string | null;
  promotional_price_amount?: number | string | null;
  promotional_price_amount_eur?: number | string | null;
  promotion_valid_until?: string | null;
};

const toNumber = (value?: number | string | null) => {
  if (value == null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};

/** Keep only amounts the API actually sent. Do not invent the other currency. */
export function resolveDualPrices(pricePln?: number | null, priceEur?: number | null) {
  const pln = pricePln != null && !Number.isNaN(pricePln) ? pricePln : null;
  const eur = priceEur != null && !Number.isNaN(priceEur) ? priceEur : null;
  return { pln, eur };
}

export function getServicePrice(
  service: Priced | null | undefined,
  currency: AppCurrency,
  options?: { preferPromo?: boolean },
): number | null {
  if (!service) return null;
  const preferPromo = options?.preferPromo !== false;
  const hasPromo = toNumber(service.promotional_price_amount) != null
    || toNumber(service.promotional_price_amount_eur) != null;
  const promoStillValid = !service.promotion_valid_until
    || new Date(`${service.promotion_valid_until}T23:59:59`) >= new Date();
  const promoActive = preferPromo && hasPromo && promoStillValid;

  const regular = resolveDualPrices(
    toNumber(service.price_amount),
    toNumber(service.price_amount_eur),
  );
  const promo = resolveDualPrices(
    toNumber(service.promotional_price_amount),
    toNumber(service.promotional_price_amount_eur),
  );
  const source = promoActive ? promo : regular;
  return currency === 'EUR' ? source.eur : source.pln;
}

export function formatMoney(
  amount: number | string | null | undefined,
  currency: AppCurrency = 'PLN',
): string {
  const value = toNumber(amount);
  if (value == null) return PRICE_ON_REQUEST;
  const rounded = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(2);
  return currency === 'EUR' ? `${rounded} €` : `${rounded} zł`;
}

type PricedWithOptions = Priced & {
  price_is_indicative?: boolean;
  options?: Array<Priced & { is_active?: boolean }> | null;
};

function activeOptions(service: PricedWithOptions | null | undefined) {
  return (service?.options || []).filter((item) => item.is_active !== false);
}

/** Salon flagged the service as priced after a consultation. */
export function isIndividuallyPriced(service: PricedWithOptions | null | undefined): boolean {
  if (!service?.price_is_indicative) return false;
  const optionHasPrice = activeOptions(service).some(
    (item) => getServicePrice(item, 'PLN') != null || getServicePrice(item, 'EUR') != null,
  );
  if (optionHasPrice) return false;
  return getServicePrice(service, 'PLN') == null && getServicePrice(service, 'EUR') == null;
}

export function serviceHasListedPrice(
  service: PricedWithOptions | null | undefined,
  currency: AppCurrency = 'PLN',
): boolean {
  if (!service || isIndividuallyPriced(service)) return false;
  const options = activeOptions(service);
  if (options.length > 0) {
    return options.some((item) => getServicePrice(item, currency) != null || getServicePrice(item, 'PLN') != null);
  }
  return getServicePrice(service, currency) != null || getServicePrice(service, 'PLN') != null;
}

export function formatServicePrice(
  service: PricedWithOptions | null | undefined,
  currency: AppCurrency,
  options?: { preferPromo?: boolean; individuallyPricedLabel?: string; priceOnRequestLabel?: string; fromLabel?: string },
): string {
  const indicative = options?.individuallyPricedLabel || PRICE_ON_REQUEST;
  const onRequest = options?.priceOnRequestLabel || PRICE_ON_REQUEST;
  const fromLabel = options?.fromLabel || 'od';
  if (!service) return onRequest;
  if (isIndividuallyPriced(service)) return indicative;

  const listed = activeOptions(service);
  if (listed.length > 0) {
    const inSelected = listed
      .map((item) => getServicePrice(item, currency, options))
      .filter((amount): amount is number => amount != null);
    if (inSelected.length) {
      return `${fromLabel} ${formatMoney(Math.min(...inSelected), currency)}`;
    }
    if (currency !== 'PLN') {
      const inPln = listed
        .map((item) => getServicePrice(item, 'PLN', options))
        .filter((amount): amount is number => amount != null);
      if (inPln.length) return `${fromLabel} ${formatMoney(Math.min(...inPln), 'PLN')}`;
    }
    return onRequest;
  }

  const pln = getServicePrice(service, 'PLN', options);
  if (pln == null) return onRequest;
  if (currency === 'EUR') {
    const eur = getServicePrice(service, 'EUR', options);
    if (eur != null) return formatMoney(eur, 'EUR');
  }
  return formatMoney(pln, 'PLN');
}
