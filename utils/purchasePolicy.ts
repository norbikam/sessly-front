import { equivalentStoreProducts } from './billingPlans';

export type StorePackageRef = {
  identifier: string;
  productIdentifier: string;
};

/** Buy only the product the API named. Never fall back to $rc_monthly or package 0. */
export function selectStorePackage<T extends StorePackageRef>(
  packages: T[],
  productId: string | null | undefined,
): T | null {
  const aliases = new Set(equivalentStoreProducts(productId));
  if (aliases.size === 0) return null;
  return packages.find((item) => aliases.has(item.productIdentifier)) || null;
}

export function missingProductMessage(productId: string | null | undefined): string {
  const id = (productId || '').trim() || 'nieznany';
  return `Brak produktu ${id} w ofercie sklepu. Nie kupujemy innego pakietu.`;
}

export type PurchaseOutcome = {
  ok: boolean;
  pending: boolean;
  message: string;
};

/** Success only when the location entitlement is active. */
export function purchaseOutcome(entitlementActive: boolean): PurchaseOutcome {
  if (entitlementActive) {
    return {
      ok: true,
      pending: false,
      message: 'Subskrypcja aktywna. Status zaktualizuje się za chwilę.',
    };
  }
  return {
    ok: false,
    pending: true,
    message: 'Płatność przyjęta, sprawdzamy status.',
  };
}
