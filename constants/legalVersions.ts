/** Identifiers the sessly-b legal API expects. Do not rename. */
export const HEALTH_CONSENT_VERSION = 'health_consent_v1';
export const TERMS_VERSION = 'terms_v2.0';
export const DPA_VERSION = 'dpa_v1';
export const ENTREPRENEUR_DECLARATION_VERSION = 'entrepreneur_declaration_v1';
export const PROFESSIONAL_CHARACTER_VERSION = 'professional_character_v1';
export const MEDICAL_CREDENTIALS_VERSION = 'medical_credentials_v1';
export const PROMO_PUSH_VERSION = 'promo_push_v1';
export const PROMO_EMAIL_VERSION = 'promo_email_v1';

export const MEDICAL_CATEGORIES = ['doctor', 'aesthetic'] as const;
export type MedicalCategory = (typeof MEDICAL_CATEGORIES)[number];

export const NOTES_MAX_LENGTH = 200;
export const REPORT_EXPLANATION_MIN = 20;
export const CONTACT_MESSAGE_MIN = 10;

export const TERMS_URL = 'https://sessly.pl/terms';
export const PRIVACY_URL = 'https://sessly.pl/privacy';
export const DPA_URL = 'https://sessly.pl/umowa-powierzenia';
export const PRICING_URL = 'https://sessly.pl/cennik';
export const RANKING_URL = 'https://sessly.pl/ranking';

export function isMedicalCategory(category?: string | null): boolean {
  return category === 'doctor' || category === 'aesthetic';
}

export const REPORT_REASONS = [
  { id: 'illegal', label: 'Treść niezgodna z prawem (np. zniesławienie, groźby, naruszenie praw autorskich, oszustwo, dane osobowe bez zgody)' },
  { id: 'fake_review', label: 'Fałszywa lub kupiona opinia' },
  { id: 'not_a_visit', label: 'Opinia nie dotyczy rzeczywistej wizyty' },
  { id: 'abusive', label: 'Treść obraźliwa, wulgarna lub dyskryminująca' },
  { id: 'spam', label: 'Spam lub reklama' },
  { id: 'health_data', label: 'Ujawnia informacje o zdrowiu lub inne dane wrażliwe' },
  { id: 'impersonation', label: 'Salon podszywa się pod kogoś lub podaje nieprawdziwe dane' },
  { id: 'unlicensed_medical', label: 'Usługa medyczna oferowana bez uprawnień' },
  { id: 'other', label: 'Inne naruszenie Regulaminu' },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]['id'];
export type ReportTargetType = 'review' | 'image' | 'business' | 'business_reply';

export const MEDICAL_ENTITY_TYPES = [
  { id: 'medical_entity', label: 'podmiot leczniczy' },
  { id: 'doctor_practice', label: 'praktyka zawodowa lekarza / lekarza dentysty' },
  { id: 'nurse_practice', label: 'praktyka zawodowa pielęgniarki' },
  { id: 'physio_practice', label: 'praktyka zawodowa fizjoterapeuty' },
  { id: 'other', label: 'inna' },
] as const;

export const REGISTRY_AUTHORITIES = [
  'Wojewoda dolnośląski',
  'Wojewoda kujawsko-pomorski',
  'Wojewoda lubelski',
  'Wojewoda lubuski',
  'Wojewoda łódzki',
  'Wojewoda małopolski',
  'Wojewoda mazowiecki',
  'Wojewoda opolski',
  'Wojewoda podkarpacki',
  'Wojewoda podlaski',
  'Wojewoda pomorski',
  'Wojewoda śląski',
  'Wojewoda świętokrzyski',
  'Wojewoda warmińsko-mazurski',
  'Wojewoda wielkopolski',
  'Wojewoda zachodniopomorski',
  'Okręgowa rada lekarska',
  'Okręgowa rada pielęgniarek i położnych',
  'Krajowa Rada Fizjoterapeutów',
] as const;

export const MEDICAL_PROFESSIONS = [
  'lekarz',
  'lekarz dentysta',
  'pielęgniarka',
  'położna',
  'fizjoterapeuta',
  'inny',
] as const;

/** Factors the ranking API actually scores. Free slots and reliability are omitted. */
export const RANKING_FACTORS = [
  'Dopasowanie do zapytania i filtrów — kategoria, nazwa usługi lub salonu, miasto lub obszar mapy, wybrane filtry.',
  'Odległość od lokalizacji albo wskazanego miejsca — jeżeli udostępnisz lokalizację albo wybierzesz obszar.',
  'Oceny i liczba opinii.',
  'Kompletność profilu (opis, zdjęcia, godziny otwarcia, cennik usług).',
] as const;

export const RANKING_BODY = `Kolejność salonów w wynikach wyszukiwania, w kategoriach i na mapie zależy od następujących głównych parametrów, w tej kolejności:

1. Dopasowanie do zapytania i filtrów — kategoria, nazwa usługi lub salonu, miasto lub obszar mapy, wybrane filtry.
2. Odległość od lokalizacji albo wskazanego miejsca — jeżeli udostępnisz lokalizację albo wybierzesz obszar.
3. Oceny i liczba opinii.
4. Kompletność profilu (opis, zdjęcia, godziny otwarcia, cennik usług).

Warunkiem widoczności jest aktywny okres próbny, aktywna subskrypcja albo plan przyznany przez Sessly. Wysokość opłat ani plan nie wpływają na pozycję. Sessly nie oferuje płatnego wyróżniania. Jeżeli je wprowadzi, wyróżnione wyniki będą wyraźnie oznaczone.

Możesz zmienić sortowanie lub zawęzić wyniki filtrami. Wybrane sortowanie ma wówczas pierwszeństwo.

Salony oferują usługi jako przedsiębiorcy — umowę o usługę zawierasz z salonem, a nie z Sessly.`;

export const LOCAL_STORAGE_NOTICE =
  'Sessly używa wyłącznie niezbędnej pamięci przeglądarki — do utrzymania logowania, zapamiętania języka i ochrony przed nadużyciami. Nie używamy cookies analitycznych ani reklamowych. Mapa jest pobierana z serwerów OpenStreetMap.';

/**
 * Placeholders until the owner pastes the final Cennik and DPA.
 * Replace PRICING_DOCUMENT and DPA_DOCUMENT in this file only.
 */
export const PRICING_DOCUMENT = `Cennik Sessly

Wersja dokumentu: do podmiany w constants/legalVersions.ts (PRICING_DOCUMENT).

Tu wstawimy pełny cennik. Do czasu publikacji treści obowiązuje informacja z ekranu subskrypcji: 125 zł netto za lokalizację miesięcznie (153,75 zł brutto) po 90 dniach okresu próbnego, o ile sklep nie poda innej ceny w priceString.

To jest jedyne miejsce treści cennika na stronie i w aplikacji.`;

export const DPA_DOCUMENT = `Umowa powierzenia przetwarzania danych osobowych

Wersja dokumentu: dpa_v1. Treść do podmiany w constants/legalVersions.ts (DPA_DOCUMENT).

Tu wstawimy Załącznik nr 1 do Regulaminu. Do czasu publikacji pełnej umowy rejestracja salonu i tak zapisuje akceptację wersji dpa_v1.

To jest jedyne miejsce treści umowy powierzenia na stronie i w aplikacji.`;
