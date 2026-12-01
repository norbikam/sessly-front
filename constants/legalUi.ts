import type { BillingPlanId } from '../utils/billingPlans';
import { NOTES_MAX_LENGTH } from './legalVersions';

export function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{([a-z0-9_]+)\}/gi, (_, key) => String(vars[key] ?? ''));
}

export const HEALTH_INTRO_TITLE = 'Ta wizyta dotyczy usługi medycznej';

export function healthIntro(placeName: string) {
  return `Sam fakt umówienia wizyty u lekarza lub w placówce medycznej może ujawniać informacje o Twoim zdrowiu. Dlatego potrzebujemy Twojej wyraźnej zgody.

Kto przetwarza dane: SESSLY sp. z o.o. (Słupsk) — tylko w celu obsługi tej rezerwacji w aplikacji. Za świadczenie i dokumentację medyczną odpowiada ${placeName}. Sessly nie jest placówką medyczną.
Po co: przyjęcie rezerwacji i przekazanie jej placówce, powiadomienia o wizycie, historia wizyt na Twoim koncie.
Jak długo: do wycofania zgody lub usunięcia konta, najdłużej 24 miesiące od daty wizyty.
Nie wpisuj w uwagach objawów, rozpoznań ani leków — przekaż je bezpośrednio w placówce.
Powiadomienia o tej wizycie nie będą zawierać nazwy usługi ani specjalisty. Niektórzy nasi dostawcy (e-mail, push) działają w USA — na podstawie standardowych klauzul umownych i Data Privacy Framework.
Zgoda jest dobrowolna. Bez niej nie umówisz tej wizyty przez Sessly — możesz umówić się bezpośrednio w placówce. Zgodę możesz wycofać w każdej chwili: Konto → Prywatność.`;
}

export function healthCheckbox(placeName: string, serviceName: string, when: string) {
  return `Wyrażam wyraźną zgodę na przetwarzanie przez SESSLY sp. z o.o. moich danych dotyczących zdrowia — informacji, że umawiam wizytę w ${placeName} (${serviceName}, ${when}) — w celu dokonania tej rezerwacji, przekazania jej placówce, wysyłania mi powiadomień o wizycie i zapisania jej w historii mojego konta. Wiem, że mogę wycofać zgodę w każdej chwili, a wycofanie nie wpływa na zgodność z prawem wcześniejszego przetwarzania.`;
}

export function healthValidation(phone?: string | null) {
  const contact = phone?.trim() ? phone.trim() : 'numer podany na profilu placówki';
  return `Aby umówić wizytę medyczną przez Sessly, zaznacz zgodę powyżej. Możesz też umówić się bezpośrednio w placówce: ${contact}.`;
}

export const MEDICAL_NOTES_PLACEHOLDER =
  'Np. „pierwsza wizyta”, „proszę o kontakt SMS”. Nie wpisuj objawów ani innych informacji o zdrowiu.';

export function notesCounter(length: number) {
  return `${length}/${NOTES_MAX_LENGTH}`;
}

export function bookingDisclosure(input: {
  salonName: string;
  price: string;
  duration: string;
  hours: number | string;
}) {
  return `Usługę świadczy ${input.salonName} — przedsiębiorca. Umowę o usługę zawierasz z salonem, a nie z Sessly; reklamacje usługi zgłaszasz salonowi. Cena: ${input.price} · czas: ${input.duration}. Płatność bezpośrednio w salonie — Sessly nie pobiera od Ciebie opłat. Bezpłatna zmiana lub odwołanie do ${input.hours} h przed wizytą. Dokonując rezerwacji, akceptujesz Regulamin.`;
}

export const MEDICAL_REVIEW_HINT =
  'Twoja opinia będzie widoczna jako „Zweryfikowany pacjent” — bez imienia i zdjęcia. Nie opisuj swojego stanu zdrowia, rozpoznań ani leczenia.';

export const AUTHOR_DELETED = 'Użytkownik usunięty';
export const AUTHOR_MEDICAL = 'Zweryfikowany pacjent';

export function reviewAuthor(input: {
  medical: boolean;
  firstName?: string | null;
  username?: string | null;
  authorLabel?: string | null;
}) {
  if (input.medical) return AUTHOR_MEDICAL;
  if (input.authorLabel?.trim()) return input.authorLabel.trim();
  const name = input.firstName?.trim() || input.username?.trim();
  return name || AUTHOR_DELETED;
}

export const PROMO_PUSH_LABEL =
  'Chcę otrzymywać powiadomienia push o promocjach i nowościach salonów, które obserwuję, oraz o ofertach Sessly. (opcjonalnie)';

export const PROMO_EMAIL_LABEL =
  'Chcę otrzymywać e-maile o promocjach i nowościach salonów, które obserwuję, oraz o ofertach Sessly. (opcjonalnie)';

export const PROMO_WITHDRAW_HINT =
  'Zgodę możesz wycofać w każdej chwili w Konto → Powiadomienia. [Polityka prywatności](https://sessly.pl/privacy)';

export const PROMO_HINT =
  'Informacje handlowe wysyłamy tylko, gdy włączysz tę opcję. Nie dotyczy placówek medycznych.';

export const PROMO_PROMPT_TITLE = 'Chcesz wiedzieć o promocjach obserwowanych salonów?';
export const PROMO_PROMPT_BODY =
  'Zmieniliśmy zasady: informacje o promocjach wysyłamy tylko osobom, które same je włączą.';

export const ENTREPRENEUR_TEMPLATE =
  'Oświadczam, że zakładam Konto Salonu jako przedsiębiorca (prowadzę działalność gospodarczą lub zawodową) albo jako osoba uprawniona do reprezentowania przedsiębiorcy {nazwa_firmy}, NIP {nip}, i jestem umocowany(-a) do zawarcia w jego imieniu umowy z SESSLY sp. z o.o., w tym Umowy powierzenia przetwarzania danych osobowych.';

export const CLIENT_TERMS_LABEL =
  'Akceptuję [Regulamin](https://sessly.pl/terms) i zapoznałem(-am) się z [Polityką prywatności](https://sessly.pl/privacy).';

export const TERMS_ACCEPT_LABEL =
  'Akceptuję [Regulamin](https://sessly.pl/terms) wraz z [Cennikiem](https://sessly.pl/cennik) i zapoznałem(-am) się z [Polityką prywatności](https://sessly.pl/privacy).';

export const DPA_ACCEPT_LABEL =
  'Zawieram z SESSLY sp. z o.o. [Umowę powierzenia przetwarzania danych osobowych](https://sessly.pl/umowa-powierzenia) (Załącznik nr 1 do Regulaminu) w zakresie danych, które mój Salon wprowadza do Panelu Salonu (m.in. klienci umówieni telefonicznie, notatki, dane pracowników).';

export const JDG_TITLE = 'Prowadzisz jednoosobową działalność gospodarczą? (opcjonalnie)';
export const JDG_BODY =
  'Jeżeli umowa z Sessly nie ma dla Ciebie charakteru zawodowego, przysługują Ci niektóre uprawnienia konsumenta (m.in. prawo odstąpienia w ciągu 14 dni, ochrona przed klauzulami niedozwolonymi). Możesz złożyć oświadczenie, że umowa ma dla Ciebie charakter zawodowy — nie jest to obowiązkowe.';
export const JDG_CHECK =
  'Oświadczam, że umowa z Sessly ma dla mnie charakter zawodowy.';

export const MEDICAL_FORM_TITLE = 'Kategoria medyczna — potwierdź uprawnienia';
export const MEDICAL_FORM_INTRO =
  'Usługi w tej kategorii są świadczeniami zdrowotnymi. Mogą je oferować wyłącznie podmioty wykonujące działalność leczniczą. Zabiegi kosmetyczne, które nie są świadczeniami zdrowotnymi, dodaj w kategorii „Uroda i kosmetyka”.';

export function medicalDeclaration(companyName: string) {
  return `Oświadczam, że ${companyName} jest wpisany(-a) do rejestru podmiotów wykonujących działalność leczniczą pod podanym numerem księgi rejestrowej, osoby udzielające świadczeń w tej Lokalizacji posiadają prawo wykonywania zawodu i kwalifikacje do udzielania oferowanych świadczeń, a podmiot posiada obowiązkowe ubezpieczenie OC. Zobowiązuję się w ciągu 3 dni roboczych poinformować Sessly o utracie, zawieszeniu lub ograniczeniu tych uprawnień. Dokumentację medyczną prowadzę poza Sessly i nie wprowadzam do Panelu Salonu informacji o stanie zdrowia pacjentów. Przyjmuję do wiadomości, że Sessly nie jest podmiotem leczniczym, może zweryfikować te dane w publicznych rejestrach, a podanie nieprawdziwych informacji skutkuje ukryciem Lokalizacji i może skutkować rozwiązaniem umowy (§ 18a Regulaminu).`;
}

export const MEDICAL_ADS_NOTE =
  'Informacje o świadczeniach zdrowotnych nie mogą mieć cech reklamy (art. 14 ustawy o działalności leczniczej). W kategoriach medycznych funkcje promocji są niedostępne.';

export const DELETE_OWNER_NOTE =
  'Usunięcie konta nie anuluje subskrypcji kupionej w App Store lub Google Play — anuluj ją w ustawieniach sklepu. Przed usunięciem możesz pobrać dane Salonu (Panel Salonu → Eksport).';

export const DELETE_MEDICAL_NOTE =
  'Pamiętaj, że dokumentację medyczną prowadzisz poza Sessly — usunięcie konta usuwa kalendarz wizyt w Sessly.';

export function periodPricePhrase(amount: string, plan: BillingPlanId = 'monthly') {
  if (plan === 'semiannual') return `${amount} za 6 miesięcy`;
  if (plan === 'annual') return `${amount} za 12 miesięcy`;
  return `${amount} / miesiąc`;
}

export function subscriptionVariantA(location: string, trialEnd: string, pricePhrase: string) {
  return `Sessly dla Salonów — Subskrypcja Lokalizacji „${location}”
Okres próbny tej Lokalizacji trwa do ${trialEnd} i jest bezpłatny. Jeśli kupisz subskrypcję teraz, płatny okres zacznie się od razu, a pozostałe dni próbne przepadną — możesz też kupić ją bliżej końca okresu próbnego.
${pricePhrase}, bez limitu pracowników, bez prowizji od wizyt.`;
}

export function subscriptionVariantB(location: string, pricePhrase: string) {
  return `Sessly dla Salonów — Subskrypcja Lokalizacji „${location}”
${pricePhrase}, bez limitu pracowników, bez prowizji od wizyt.`;
}

function renewalEvery(plan: BillingPlanId) {
  if (plan === 'semiannual') return 'co 6 miesięcy';
  if (plan === 'annual') return 'co 12 miesięcy';
  return 'co miesiąc';
}

export function subscriptionIos(plan: BillingPlanId = 'monthly') {
  return `Płatność zostanie pobrana z konta Apple ID po potwierdzeniu zakupu. Subskrypcja odnawia się automatycznie ${renewalEvery(plan)} w tej samej cenie, chyba że wyłączysz automatyczne odnawianie co najmniej 24 godziny przed końcem bieżącego okresu. Opłata za kolejny okres jest pobierana w ciągu 24 godzin przed jego rozpoczęciem. Subskrypcją zarządzasz i anulujesz ją w Ustawieniach → Twoje imię i nazwisko (Apple ID) → Subskrypcje. Usunięcie aplikacji lub konta nie anuluje subskrypcji.`;
}

export function subscriptionAndroid(plan: BillingPlanId = 'monthly') {
  return `Płatność zostanie pobrana z konta Google Play po potwierdzeniu zakupu. Subskrypcja odnawia się automatycznie ${renewalEvery(plan)}, dopóki jej nie anulujesz. Możesz anulować w każdej chwili w Google Play → Profil → Płatności i subskrypcje → Subskrypcje; dostęp zachowasz do końca opłaconego okresu. Usunięcie aplikacji lub konta nie anuluje subskrypcji.`;
}

export const SUBSCRIPTION_IOS = subscriptionIos('monthly');
export const SUBSCRIPTION_ANDROID = subscriptionAndroid('monthly');

export const SUBSCRIPTION_WITHDRAWAL =
  'Masz prawo odstąpić od umowy w ciągu 14 dni (§ 24 Regulaminu). Jeśli chcesz, żebyśmy zaczęli świadczyć usługę przed upływem tego terminu, przy odstąpieniu zapłacisz za okres do chwili odstąpienia; zwroty za zakupy w sklepie realizuje Apple / Google.';

export function subscribeButton(amount: string, plan: BillingPlanId = 'monthly') {
  return `Subskrybuj za ${periodPricePhrase(amount, plan)}`;
}
