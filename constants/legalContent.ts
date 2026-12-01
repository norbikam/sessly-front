import { DPA_MD, PRICING_MD, PRIVACY_MD, TERMS_MD } from './legalBodies';

export { PRICING_DOCUMENT, DPA_DOCUMENT, RANKING_BODY, TERMS_VERSION } from './legalVersions';

/** Change this one value at release. Documents keep the token [DATA_PUBLIKACJI]. */
export const LEGAL_PUBLICATION_DATE = '[DATA_PUBLIKACJI]';

export function applyPublicationDate(text: string): string {
  return text.split('[DATA_PUBLIKACJI]').join(LEGAL_PUBLICATION_DATE);
}

export const TERMS_TITLE = 'Regulamin serwisu i aplikacji Sessly';
export const PRIVACY_TITLE = 'Polityka prywatności Sessly';
export const PRICING_TITLE = 'Cennik Sessly dla Salonów';
export const DPA_TITLE = 'Umowa powierzenia przetwarzania danych osobowych';

export const TERMS_BODY = applyPublicationDate(TERMS_MD);
export const PRIVACY_BODY = applyPublicationDate(PRIVACY_MD);
export const PRICING_BODY = applyPublicationDate(PRICING_MD);
export const DPA_BODY = applyPublicationDate(DPA_MD);
