/** Shared web language and currency. Static pages and the Expo shell both use this. */

export const LANGUAGE_KEY = 'sessly_language';
export const CURRENCY_KEY = 'sessly_currency';
export const LOCALE_EVENT = 'sessly-locale';

const LANGUAGES = ['pl', 'en', 'de'];
const CURRENCIES = ['PLN', 'EUR'];

export function normalizeLanguage(value) {
  return LANGUAGES.includes(value) ? value : null;
}

export function normalizeCurrency(value) {
  return CURRENCIES.includes(value) ? value : null;
}

export function readWebLocale(storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  let language = 'pl';
  let currency = 'PLN';
  try {
    language = normalizeLanguage(store?.getItem(LANGUAGE_KEY)) || 'pl';
    currency = normalizeCurrency(store?.getItem(CURRENCY_KEY)) || 'PLN';
  } catch {
    language = 'pl';
    currency = 'PLN';
  }
  return { language, currency };
}

export function writeWebLocale(patch, storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const current = readWebLocale(store);
  const next = {
    language: normalizeLanguage(patch?.language) || current.language,
    currency: normalizeCurrency(patch?.currency) || current.currency,
  };
  try {
    store?.setItem(LANGUAGE_KEY, next.language);
    store?.setItem(CURRENCY_KEY, next.currency);
  } catch {
    /* private mode */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: next }));
  }
  return next;
}

/**
 * Logged-in server preferences win, except while a local change is still saving.
 * Logged-out callers pass no server values and keep the browser choice.
 */
export function resolveLocale({
  localLanguage,
  localCurrency,
  serverLanguage,
  serverCurrency,
  pending = false,
} = {}) {
  const local = {
    language: normalizeLanguage(localLanguage) || 'pl',
    currency: normalizeCurrency(localCurrency) || 'PLN',
  };
  if (pending) return local;
  return {
    language: normalizeLanguage(serverLanguage) || local.language,
    currency: normalizeCurrency(serverCurrency) || local.currency,
  };
}

export function applyDocumentLanguage(language) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = normalizeLanguage(language) || 'pl';
}

export function finishLocalePaint() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.remove('sessly-i18n-pending');
}

const STRINGS = {
  pl: {
    'nav.search': 'Szukaj',
    'nav.map': 'Mapa',
    'nav.favorites': 'Ulubione',
    'nav.appointments': 'Wizyty',
    'nav.forBusiness': 'Dla firm',
    'nav.panel': 'Panel salonu',
    'nav.bookings': 'Rezerwacje',
    'nav.services': 'Usługi',
    'nav.staff': 'Personel',
    'nav.payments': 'Płatności',
    'nav.mySchedule': 'Mój grafik',
    'nav.calendar': 'Kalendarz',
    'nav.notifications': 'Powiadomienia',
    'nav.notificationsCount': 'Powiadomienia ({count})',
    'nav.account': 'Konto',
    'nav.settings': 'Ustawienia',
    'nav.editProfile': 'Edytuj profil',
    'nav.signOut': 'Wyloguj się',
    'nav.signIn': 'Zaloguj się',
    'nav.register': 'Załóż konto',
    'nav.menuOpen': 'Otwórz menu',
    'nav.menuClose': 'Zamknij menu',
    'nav.accountMenu': 'Menu konta',
    'nav.home': 'Sessly, strona główna',
    'nav.main': 'Główne',
    'footer.home': 'Strona główna',
    'locale.language': 'Język',
    'locale.currency': 'Waluta',
    'locale.choose': 'Język i waluta',
    'locale.close': 'Zamknij',
    'footer.product': 'Produkt',
    'footer.legal': 'Informacje prawne',
    'footer.map': 'Mapa salonów',
    'footer.forBusiness': 'Dla firm',
    'footer.account': 'Konto',
    'footer.settings': 'Ustawienia',
    'footer.privacy': 'Polityka prywatności',
    'footer.terms': 'Regulamin',
    'footer.pricing': 'Cennik',
    'footer.dpa': 'Umowa powierzenia',
    'footer.ranking': 'Kolejność wyników',
    'footer.note': 'Sessly używa wyłącznie niezbędnej pamięci przeglądarki — do utrzymania logowania, zapamiętania języka i ochrony przed nadużyciami. Nie używamy cookies analitycznych ani reklamowych. Mapa jest pobierana z serwerów OpenStreetMap.',
    'landing.skip': 'Przejdź do salonów',
    'landing.heroTitle': 'Umów wizytę',
    'landing.heroLede': 'Wybierz usługę i miasto. Porównaj salony beauty i wellness i zarezerwuj termin online.',
    'landing.serviceLabel': 'Usługa lub salon',
    'landing.servicePlaceholder': 'np. depilacja, laser, fryzjer',
    'landing.cityLabel': 'Miasto',
    'landing.cityPlaceholder': 'np. Słupsk',
    'landing.near': 'W pobliżu',
    'landing.search': 'Szukaj',
    'landing.categories': 'Kategorie',
    'landing.featured': 'Polecane',
    'landing.salons': 'Salony',
    'landing.nearest': 'Najbliższe',
    'landing.showMap': 'Pokaż na mapie',
    'landing.map': 'Mapa',
    'landing.openMap': 'Otwórz mapę',
    'landing.book': 'Umów wizytę',
    'landing.popular': 'Popularne zabiegi',
    'landing.bizTitle': 'Prowadzisz salon?',
    'landing.bizCta': 'Oferta dla firm',
    'landing.bizBody': 'Grafik, rezerwacje online i przypomnienia dla klientów. {days} dni za darmo, potem {net} zł netto / mc za lokalizację ({gross} zł brutto).',
    'landing.all': 'Wszystkie',
    'landing.searching': 'Szukamy salonów…',
    'landing.emptyTitle': 'Brak wyników',
    'landing.emptyBody': 'Zmień frazę, miasto albo kategorię.',
    'landing.homeIn': 'Twoje salony, terminy i wyszukiwanie w jednym miejscu.',
    'landing.homeOut': 'Wybierz usługę i miasto. Porównaj salony beauty i wellness i zarezerwuj termin online.',
    'landing.hello': 'Umów wizytę',
    'landing.helloName': 'Cześć, {name}',
    'landing.visitsNone': 'Twoje wizyty',
    'landing.visitsOne': '1 nadchodząca wizyta',
    'landing.visitsMany': '{count} nadchodzące wizyty',
    'landing.favoriteSalons': 'Ulubione salony',
    'landing.nearCity': 'W pobliżu: {city}',
    'landing.locationDenied': 'Lokalizacja wyłączona — spróbuj ponownie',
    'landing.locationBusy': 'Szukam lokalizacji…',
    'landing.useLocation': 'Użyj mojej lokalizacji',
    'landing.noMap': 'Żaden salon nie ma jeszcze punktu na mapie.',
    'landing.mapLabel': 'Mapa salonów',
    'landing.catalogPending': 'Katalog w przygotowaniu',
    'landing.noResults': 'Brak wyników',
    'landing.clear': 'Pokaż wszystkie salony',
    'landing.availableNow': 'Dostępne teraz',
    'landing.emptySoonTitle': 'Salony pojawią się tutaj',
    'landing.emptySoonBody': 'Sessly łączy klientów z salonami beauty i wellness. Pierwsze wizytówki są właśnie dodawane.',
    'landing.emptyFiltersTitle': 'Brak salonów dla tych filtrów',
    'landing.emptyFiltersBody': 'W kategorii „{category}” nie ma jeszcze salonu w miejscowości {city}.',
    'landing.emptyCityTitle': 'W „{city}” nie ma jeszcze salonów',
    'landing.emptyCityBody': 'Sieć Sessly dopiero rośnie. Poniżej są salony, które już przyjmują rezerwacje.',
    'landing.emptyCategoryTitle': 'Kategoria „{category}” jest jeszcze pusta',
    'landing.emptyCategoryBody': 'Żaden salon nie oznaczył tej kategorii. Możesz zobaczyć miejsca, które już są na Sessly.',
    'landing.emptyQueryTitle': 'Brak wyników dla „{query}”',
    'landing.emptyQueryBody': 'Spróbuj krótszej nazwy usługi albo wyczyść wyszukiwanie.',
    'landing.emptyGenericTitle': 'Nic nie pasuje do tego wyszukiwania',
    'landing.emptyGenericBody': 'Zmień usługę, miasto albo kategorię.',
    'landing.nearSorted': 'Salony ułożone od najbliższych.',
    'landing.geoUnsupported': 'Ta przeglądarka nie udostępnia lokalizacji. Wpisz miasto.',
    'landing.geoDenied': 'Lokalizacja jest wyłączona. Wpisz miasto ręcznie.',
    'landing.geoFailed': 'Nie udało się odczytać lokalizacji. Wpisz miasto ręcznie.',
    'landing.ownSalon': 'Prowadzę salon',
    'landing.favoriteAdd': 'Dodaj do ulubionych',
    'landing.favoriteRemove': 'Usuń z ulubionych',
    'landing.salonFallback': 'Salon',
    'firm.skip': 'Przejdź do oferty',
    'firm.title': 'Sessly dla salonów',
    'firm.lede': 'Klienci umawiają się online, a salon prowadzi grafik, usługi i personel w jednym miejscu — w przeglądarce i w aplikacji. Sessly jest oprogramowaniem do rezerwacji. Zabiegi wykonują niezależne salony.',
    'firm.eyebrow': 'Subskrypcja lokalizacji',
    'firm.netUnit': 'netto / mc',
    'firm.gross': 'brutto za lokalizację',
    'firm.trial': '{days} dni za darmo, za każdą lokalizację.',
    'firm.note': 'Po 90 dniach płacisz kartą na sessly.pl (Stripe) albo w aplikacji mobilnej przez App Store lub Google Play.',
    'firm.register': 'Załóż konto salonu',
    'firm.haveAccount': 'Mam konto',
    'firm.includes': 'Co obejmuje panel',
    'firm.forClients': 'Dla klientów',
    'firm.forClientsBody': 'Wizytówka salonu, cennik i rezerwacja terminu bez telefonowania.',
    'firm.forSalon': 'Dla salonu',
    'firm.forSalonBody': 'Lokalizacje, usługi, personel, godziny otwarcia i kalendarz wizyt.',
    'firm.online': 'Online i mobile',
    'firm.onlineBody': 'Ten sam panel na sessly.pl oraz w aplikacjach, gdy są dostępne w sklepach.',
    'firm.start': 'Jak zacząć',
    'firm.step1': 'Konto firmy',
    'firm.step1Body': 'Rejestracja na dane firmy. NIP uzupełnia nazwę i adres z rejestru.',
    'firm.step2': 'Wizytówka',
    'firm.step2Body': 'Dodaj lokalizację, usługi i osoby, które przyjmują klientów.',
    'firm.step3': 'Rezerwacje',
    'firm.step3Body': 'Po weryfikacji firmy klienci widzą salon w wyszukiwarce Sessly.',
    'firm.about': 'O spółce',
    'firm.aboutBody': 'Sessly jest produktem spółki SESSLY spółka z ograniczoną odpowiedzialnością z siedzibą w Słupsku. Nie świadczymy usług fryzjerskich ani kosmetycznych.',
    'account.title': 'Konto',
    'account.lede': 'Profil, ustawienia i dokumenty w jednym miejscu.',
    'account.checking': 'Sprawdzanie sesji…',
    'account.signIn': 'Zaloguj się',
    'account.sectionAccount': 'Konto',
    'account.sectionPrefs': 'Preferencje',
    'account.sectionPrivacy': 'Prywatność i pomoc',
    'account.edit': 'Edytuj profil',
    'account.editNote': 'Imię, zdjęcie i dane kontaktowe',
    'account.password': 'Hasło',
    'account.passwordNote': 'Zmień hasło logowania',
    'account.panel': 'Panel salonu',
    'account.panelNote': 'Grafik, usługi i profil firmy',
    'account.subscription': 'Subskrypcja',
    'account.subscriptionNote': 'Plan i płatność za miejsca',
    'account.notifications': 'Powiadomienia',
    'account.notificationsNote': 'Przypomnienia i wiadomości',
    'account.settings': 'Ustawienia',
    'account.settingsNote': 'Język, waluta i zgody',
    'account.following': 'Obserwowane',
    'account.followingNote': 'Salony, których aktualności dostajesz',
    'account.privacy': 'Prywatność',
    'account.privacyNote': 'Eksport i widoczność danych',
    'account.help': 'Pomoc',
    'account.helpNote': 'Kontakt z Sessly',
    'account.docs': 'Dokumenty',
    'account.docsNote': 'Regulamin i polityka prywatności',
    'account.signOut': 'Wyloguj się',
    'account.delete': 'Usuń konto',
    'account.deleteTitle': 'Usunąć konto?',
    'account.deleteBody': 'Przejdziesz do potwierdzenia hasłem. Tej operacji nie da się cofnąć.',
    'account.deleteContinue': 'Kontynuuj',
    'account.deleteCancel': 'Anuluj',
    'login.title': 'Zaloguj się',
    'login.lede': 'Wracasz do wizyt, ulubionych i rezerwacji.',
    'login.missing': 'Wpisz e-mail albo nazwę użytkownika i hasło.',
    'login.inactive': 'Konto nie jest jeszcze aktywne. Sprawdź e-mail i wpisz kod.',
    'login.failed': 'Nie udało się zalogować. Sprawdź dane i spróbuj ponownie.',
    'login.user': 'E-mail lub nazwa użytkownika',
    'login.password': 'Hasło',
    'login.remember': 'Zapamiętaj mnie',
    'login.forgot': 'Nie pamiętam hasła',
    'login.noAccount': 'Nie masz konta?',
    'login.register': 'Załóż konto',
  },
  en: {
    'nav.search': 'Search',
    'nav.map': 'Map',
    'nav.favorites': 'Favorites',
    'nav.appointments': 'Appointments',
    'nav.forBusiness': 'For salons',
    'nav.panel': 'Salon panel',
    'nav.bookings': 'Bookings',
    'nav.services': 'Services',
    'nav.staff': 'Staff',
    'nav.payments': 'Payments',
    'nav.mySchedule': 'My schedule',
    'nav.calendar': 'Calendar',
    'nav.notifications': 'Notifications',
    'nav.notificationsCount': 'Notifications ({count})',
    'nav.account': 'Account',
    'nav.settings': 'Settings',
    'nav.editProfile': 'Edit profile',
    'nav.signOut': 'Sign out',
    'nav.signIn': 'Sign in',
    'nav.register': 'Create account',
    'nav.menuOpen': 'Open menu',
    'nav.menuClose': 'Close menu',
    'nav.accountMenu': 'Account menu',
    'nav.home': 'Sessly, home',
    'nav.main': 'Main',
    'locale.language': 'Language',
    'locale.currency': 'Currency',
    'locale.choose': 'Language and currency',
    'locale.close': 'Close',
    'footer.home': 'Home',
    'footer.product': 'Product',
    'footer.legal': 'Legal',
    'footer.map': 'Salon map',
    'footer.forBusiness': 'For salons',
    'footer.account': 'Account',
    'footer.settings': 'Settings',
    'footer.privacy': 'Privacy policy',
    'footer.terms': 'Terms',
    'footer.pricing': 'Pricing',
    'footer.dpa': 'Data processing agreement',
    'footer.ranking': 'Result order',
    'footer.note': 'Sessly only uses essential browser storage — to keep you signed in, remember your language and prevent abuse. We do not use analytics or advertising cookies. The map is loaded from OpenStreetMap servers.',
    'landing.skip': 'Skip to salons',
    'landing.heroTitle': 'Book a visit',
    'landing.heroLede': 'Choose a service and a city. Compare beauty and wellness salons and book online.',
    'landing.serviceLabel': 'Service or salon',
    'landing.servicePlaceholder': 'e.g. waxing, laser, hair',
    'landing.cityLabel': 'City',
    'landing.cityPlaceholder': 'e.g. Słupsk',
    'landing.near': 'Nearby',
    'landing.search': 'Search',
    'landing.categories': 'Categories',
    'landing.featured': 'Featured',
    'landing.salons': 'Salons',
    'landing.nearest': 'Nearest',
    'landing.showMap': 'Show on map',
    'landing.map': 'Map',
    'landing.openMap': 'Open map',
    'landing.book': 'Book a visit',
    'landing.popular': 'Popular treatments',
    'landing.bizTitle': 'Run a salon?',
    'landing.bizCta': 'Offer for salons',
    'landing.bizBody': 'Scheduling, online booking and client reminders. {days} days free, then {net} zł net / month per location ({gross} zł gross).',
    'landing.all': 'All',
    'landing.searching': 'Looking for salons…',
    'landing.emptyTitle': 'No results',
    'landing.emptyBody': 'Try a different phrase, city or category.',
    'landing.homeIn': 'Your salons, appointments and search in one place.',
    'landing.homeOut': 'Choose a service and a city. Compare beauty and wellness salons and book online.',
    'landing.hello': 'Book a visit',
    'landing.helloName': 'Hi, {name}',
    'landing.visitsNone': 'Your appointments',
    'landing.visitsOne': '1 upcoming appointment',
    'landing.visitsMany': '{count} upcoming appointments',
    'landing.favoriteSalons': 'Favorite salons',
    'landing.nearCity': 'Nearby: {city}',
    'landing.locationDenied': 'Location is off — try again',
    'landing.locationBusy': 'Finding your location…',
    'landing.useLocation': 'Use my location',
    'landing.noMap': 'No salon has a map pin yet.',
    'landing.mapLabel': 'Salon map',
    'landing.catalogPending': 'Catalog coming soon',
    'landing.noResults': 'No results',
    'landing.clear': 'Show all salons',
    'landing.availableNow': 'Available now',
    'landing.emptySoonTitle': 'Salons will appear here',
    'landing.emptySoonBody': 'Sessly connects clients with beauty and wellness salons. The first profiles are being added.',
    'landing.emptyFiltersTitle': 'No salons match these filters',
    'landing.emptyFiltersBody': 'There is no salon in “{category}” in {city} yet.',
    'landing.emptyCityTitle': 'No salons in “{city}” yet',
    'landing.emptyCityBody': 'Sessly is still growing. Salons that already take bookings are below.',
    'landing.emptyCategoryTitle': '“{category}” is still empty',
    'landing.emptyCategoryBody': 'No salon has marked this category. You can browse places already on Sessly.',
    'landing.emptyQueryTitle': 'No results for “{query}”',
    'landing.emptyQueryBody': 'Try a shorter service name or clear the search.',
    'landing.emptyGenericTitle': 'Nothing matches this search',
    'landing.emptyGenericBody': 'Change the service, city or category.',
    'landing.nearSorted': 'Salons sorted from the nearest.',
    'landing.geoUnsupported': 'This browser does not share location. Type a city.',
    'landing.geoDenied': 'Location is off. Type a city.',
    'landing.geoFailed': 'Could not read your location. Type a city.',
    'landing.ownSalon': 'I run a salon',
    'landing.favoriteAdd': 'Add to favorites',
    'landing.favoriteRemove': 'Remove from favorites',
    'landing.salonFallback': 'Salon',
    'firm.skip': 'Skip to the offer',
    'firm.title': 'Sessly for salons',
    'firm.lede': 'Clients book online, and the salon runs the schedule, services and staff in one place — in the browser and in the app. Sessly is booking software. Treatments are performed by independent salons.',
    'firm.eyebrow': 'Location subscription',
    'firm.netUnit': 'net / month',
    'firm.gross': 'gross per location',
    'firm.trial': '{days} days free, for each location.',
    'firm.note': 'After 90 days you pay by card on sessly.pl (Stripe) or in the mobile app via the App Store or Google Play.',
    'firm.register': 'Create a salon account',
    'firm.haveAccount': 'I have an account',
    'firm.includes': 'What the panel includes',
    'firm.forClients': 'For clients',
    'firm.forClientsBody': 'Salon profile, price list and booking without a phone call.',
    'firm.forSalon': 'For the salon',
    'firm.forSalonBody': 'Locations, services, staff, opening hours and the appointment calendar.',
    'firm.online': 'Online and mobile',
    'firm.onlineBody': 'The same panel on sessly.pl and in the apps, when they are available in the stores.',
    'firm.start': 'How to start',
    'firm.step1': 'Business account',
    'firm.step1Body': 'Register with your company details. The tax ID fills in the name and address from the registry.',
    'firm.step2': 'Profile',
    'firm.step2Body': 'Add a location, services and the people who see clients.',
    'firm.step3': 'Bookings',
    'firm.step3Body': 'After the business is verified, clients see the salon in Sessly search.',
    'firm.about': 'About the company',
    'firm.aboutBody': 'Sessly is a product of SESSLY spółka z ograniczoną odpowiedzialnością, based in Słupsk. We do not provide hair or beauty treatments.',
    'account.title': 'Account',
    'account.lede': 'Profile, settings and documents in one place.',
    'account.checking': 'Checking the session…',
    'account.signIn': 'Sign in',
    'account.sectionAccount': 'Account',
    'account.sectionPrefs': 'Preferences',
    'account.sectionPrivacy': 'Privacy and help',
    'account.edit': 'Edit profile',
    'account.editNote': 'Name, photo and contact details',
    'account.password': 'Password',
    'account.passwordNote': 'Change your sign-in password',
    'account.panel': 'Salon panel',
    'account.panelNote': 'Schedule, services and business profile',
    'account.subscription': 'Subscription',
    'account.subscriptionNote': 'Plan and payment for locations',
    'account.notifications': 'Notifications',
    'account.notificationsNote': 'Reminders and messages',
    'account.settings': 'Settings',
    'account.settingsNote': 'Language, currency and consents',
    'account.following': 'Following',
    'account.followingNote': 'Salons whose news you receive',
    'account.privacy': 'Privacy',
    'account.privacyNote': 'Export and visibility of your data',
    'account.help': 'Help',
    'account.helpNote': 'Contact Sessly',
    'account.docs': 'Documents',
    'account.docsNote': 'Terms and privacy policy',
    'account.signOut': 'Sign out',
    'account.delete': 'Delete account',
    'account.deleteTitle': 'Delete account?',
    'account.deleteBody': 'You will confirm with your password. This cannot be undone.',
    'account.deleteContinue': 'Continue',
    'account.deleteCancel': 'Cancel',
    'login.title': 'Sign in',
    'login.lede': 'Back to appointments, favorites and bookings.',
    'login.missing': 'Enter an email or username and a password.',
    'login.inactive': 'The account is not active yet. Check your email and enter the code.',
    'login.failed': 'Could not sign in. Check the details and try again.',
    'login.user': 'Email or username',
    'login.password': 'Password',
    'login.remember': 'Remember me',
    'login.forgot': 'Forgot password',
    'login.noAccount': "Don't have an account?",
    'login.register': 'Create account',
  },
  de: {
    'nav.search': 'Suchen',
    'nav.map': 'Karte',
    'nav.favorites': 'Favoriten',
    'nav.appointments': 'Termine',
    'nav.forBusiness': 'Für Salons',
    'nav.panel': 'Salonbereich',
    'nav.bookings': 'Buchungen',
    'nav.services': 'Leistungen',
    'nav.staff': 'Team',
    'nav.payments': 'Zahlungen',
    'nav.mySchedule': 'Mein Plan',
    'nav.calendar': 'Kalender',
    'nav.notifications': 'Mitteilungen',
    'nav.notificationsCount': 'Mitteilungen ({count})',
    'nav.account': 'Konto',
    'nav.settings': 'Einstellungen',
    'nav.editProfile': 'Profil bearbeiten',
    'nav.signOut': 'Abmelden',
    'nav.signIn': 'Anmelden',
    'nav.register': 'Konto erstellen',
    'nav.menuOpen': 'Menü öffnen',
    'nav.menuClose': 'Menü schließen',
    'nav.accountMenu': 'Kontomenü',
    'nav.home': 'Sessly, Startseite',
    'nav.main': 'Hauptmenü',
    'footer.home': 'Startseite',
    'locale.language': 'Sprache',
    'locale.currency': 'Währung',
    'locale.choose': 'Sprache und Währung',
    'locale.close': 'Schließen',
    'footer.product': 'Produkt',
    'footer.legal': 'Rechtliches',
    'footer.map': 'Salonkarte',
    'footer.forBusiness': 'Für Salons',
    'footer.account': 'Konto',
    'footer.settings': 'Einstellungen',
    'footer.privacy': 'Datenschutz',
    'footer.terms': 'Nutzungsbedingungen',
    'footer.pricing': 'Preisliste',
    'footer.dpa': 'Auftragsverarbeitung',
    'footer.ranking': 'Ergebnisreihenfolge',
    'footer.note': 'Sessly nutzt nur den notwendigen Browserspeicher — für die Anmeldung, die Sprache und den Schutz vor Missbrauch. Wir verwenden keine Analyse- oder Werbe-Cookies. Die Karte wird von OpenStreetMap-Servern geladen.',
    'landing.skip': 'Zu den Salons',
    'landing.heroTitle': 'Termin buchen',
    'landing.heroLede': 'Wähle eine Leistung und eine Stadt. Vergleiche Beauty- und Wellness-Salons und buche online.',
    'landing.serviceLabel': 'Leistung oder Salon',
    'landing.servicePlaceholder': 'z. B. Waxing, Laser, Friseur',
    'landing.cityLabel': 'Stadt',
    'landing.cityPlaceholder': 'z. B. Słupsk',
    'landing.near': 'In der Nähe',
    'landing.search': 'Suchen',
    'landing.categories': 'Kategorien',
    'landing.featured': 'Empfohlen',
    'landing.salons': 'Salons',
    'landing.nearest': 'Am nächsten',
    'landing.showMap': 'Auf der Karte zeigen',
    'landing.map': 'Karte',
    'landing.openMap': 'Karte öffnen',
    'landing.book': 'Termin buchen',
    'landing.popular': 'Beliebte Behandlungen',
    'landing.bizTitle': 'Du führst einen Salon?',
    'landing.bizCta': 'Angebot für Salons',
    'landing.bizBody': 'Kalender, Online-Buchung und Erinnerungen für Kundinnen und Kunden. {days} Tage kostenlos, danach {net} zł netto / Monat je Standort ({gross} zł brutto).',
    'landing.all': 'Alle',
    'landing.searching': 'Salons werden gesucht…',
    'landing.emptyTitle': 'Keine Ergebnisse',
    'landing.emptyBody': 'Ändere Begriff, Stadt oder Kategorie.',
    'landing.homeIn': 'Deine Salons, Termine und die Suche an einem Ort.',
    'landing.homeOut': 'Wähle eine Leistung und eine Stadt. Vergleiche Beauty- und Wellness-Salons und buche online.',
    'landing.hello': 'Termin buchen',
    'landing.helloName': 'Hallo, {name}',
    'landing.visitsNone': 'Deine Termine',
    'landing.visitsOne': '1 bevorstehender Termin',
    'landing.visitsMany': '{count} bevorstehende Termine',
    'landing.favoriteSalons': 'Lieblingssalons',
    'landing.nearCity': 'In der Nähe: {city}',
    'landing.locationDenied': 'Standort ist aus — erneut versuchen',
    'landing.locationBusy': 'Standort wird gesucht…',
    'landing.useLocation': 'Meinen Standort verwenden',
    'landing.noMap': 'Noch kein Salon hat einen Kartenpunkt.',
    'landing.mapLabel': 'Salonkarte',
    'landing.catalogPending': 'Katalog in Vorbereitung',
    'landing.noResults': 'Keine Ergebnisse',
    'landing.clear': 'Alle Salons zeigen',
    'landing.availableNow': 'Jetzt verfügbar',
    'landing.emptySoonTitle': 'Salons erscheinen hier',
    'landing.emptySoonBody': 'Sessly verbindet Kundinnen und Kunden mit Beauty- und Wellness-Salons. Die ersten Profile werden gerade hinzugefügt.',
    'landing.emptyFiltersTitle': 'Keine Salons für diese Filter',
    'landing.emptyFiltersBody': 'In der Kategorie „{category}” gibt es in {city} noch keinen Salon.',
    'landing.emptyCityTitle': 'In „{city}” gibt es noch keine Salons',
    'landing.emptyCityBody': 'Sessly wächst noch. Unten sind Salons, die schon Buchungen annehmen.',
    'landing.emptyCategoryTitle': '„{category}” ist noch leer',
    'landing.emptyCategoryBody': 'Kein Salon hat diese Kategorie markiert. Du kannst Orte sehen, die schon auf Sessly sind.',
    'landing.emptyQueryTitle': 'Keine Ergebnisse für „{query}”',
    'landing.emptyQueryBody': 'Versuch einen kürzeren Leistungsnamen oder lösche die Suche.',
    'landing.emptyGenericTitle': 'Nichts passt zu dieser Suche',
    'landing.emptyGenericBody': 'Ändere Leistung, Stadt oder Kategorie.',
    'landing.nearSorted': 'Salons nach Entfernung sortiert.',
    'landing.geoUnsupported': 'Dieser Browser gibt den Standort nicht frei. Gib eine Stadt ein.',
    'landing.geoDenied': 'Standort ist aus. Gib eine Stadt ein.',
    'landing.geoFailed': 'Standort konnte nicht gelesen werden. Gib eine Stadt ein.',
    'landing.ownSalon': 'Ich führe einen Salon',
    'landing.favoriteAdd': 'Zu Favoriten hinzufügen',
    'landing.favoriteRemove': 'Aus Favoriten entfernen',
    'landing.salonFallback': 'Salon',
    'firm.skip': 'Zum Angebot',
    'firm.title': 'Sessly für Salons',
    'firm.lede': 'Kundinnen und Kunden buchen online, der Salon führt Kalender, Leistungen und Team an einem Ort — im Browser und in der App. Sessly ist Buchungssoftware. Behandlungen führen unabhängige Salons aus.',
    'firm.eyebrow': 'Standort-Abo',
    'firm.netUnit': 'netto / Monat',
    'firm.gross': 'brutto je Standort',
    'firm.trial': '{days} Tage kostenlos, für jeden Standort.',
    'firm.note': 'Nach 90 Tagen zahlst du per Karte auf sessly.pl (Stripe) oder in der App über den App Store oder Google Play.',
    'firm.register': 'Salonkonto erstellen',
    'firm.haveAccount': 'Ich habe ein Konto',
    'firm.includes': 'Was der Bereich enthält',
    'firm.forClients': 'Für Kundinnen und Kunden',
    'firm.forClientsBody': 'Salonprofil, Preisliste und Terminbuchung ohne Anruf.',
    'firm.forSalon': 'Für den Salon',
    'firm.forSalonBody': 'Standorte, Leistungen, Team, Öffnungszeiten und Terminkalender.',
    'firm.online': 'Online und mobil',
    'firm.onlineBody': 'Derselbe Bereich auf sessly.pl und in den Apps, sobald sie in den Stores sind.',
    'firm.start': 'So startest du',
    'firm.step1': 'Firmenkonto',
    'firm.step1Body': 'Registrierung mit Firmendaten. Die Steuernummer ergänzt Name und Adresse aus dem Register.',
    'firm.step2': 'Profil',
    'firm.step2Body': 'Füge Standort, Leistungen und Personen hinzu, die Kundinnen und Kunden empfangen.',
    'firm.step3': 'Buchungen',
    'firm.step3Body': 'Nach der Prüfung sehen Kundinnen und Kunden den Salon in der Sessly-Suche.',
    'firm.about': 'Über das Unternehmen',
    'firm.aboutBody': 'Sessly ist ein Produkt der SESSLY spółka z ograniczoną odpowiedzialnością mit Sitz in Słupsk. Wir erbringen keine Friseur- oder Kosmetikleistungen.',
    'account.title': 'Konto',
    'account.lede': 'Profil, Einstellungen und Dokumente an einem Ort.',
    'account.checking': 'Sitzung wird geprüft…',
    'account.signIn': 'Anmelden',
    'account.sectionAccount': 'Konto',
    'account.sectionPrefs': 'Einstellungen',
    'account.sectionPrivacy': 'Datenschutz und Hilfe',
    'account.edit': 'Profil bearbeiten',
    'account.editNote': 'Name, Foto und Kontaktdaten',
    'account.password': 'Passwort',
    'account.passwordNote': 'Anmeldepasswort ändern',
    'account.panel': 'Salonbereich',
    'account.panelNote': 'Plan, Leistungen und Firmenprofil',
    'account.subscription': 'Abo',
    'account.subscriptionNote': 'Tarif und Zahlung für Standorte',
    'account.notifications': 'Mitteilungen',
    'account.notificationsNote': 'Erinnerungen und Nachrichten',
    'account.settings': 'Einstellungen',
    'account.settingsNote': 'Sprache, Währung und Einwilligungen',
    'account.following': 'Beobachtet',
    'account.followingNote': 'Salons, deren Neuigkeiten du erhältst',
    'account.privacy': 'Datenschutz',
    'account.privacyNote': 'Export und Sichtbarkeit der Daten',
    'account.help': 'Hilfe',
    'account.helpNote': 'Kontakt zu Sessly',
    'account.docs': 'Dokumente',
    'account.docsNote': 'Nutzungsbedingungen und Datenschutz',
    'account.signOut': 'Abmelden',
    'account.delete': 'Konto löschen',
    'account.deleteTitle': 'Konto löschen?',
    'account.deleteBody': 'Du bestätigst mit dem Passwort. Das lässt sich nicht rückgängig machen.',
    'account.deleteContinue': 'Weiter',
    'account.deleteCancel': 'Abbrechen',
    'login.title': 'Anmelden',
    'login.lede': 'Zurück zu Terminen, Favoriten und Buchungen.',
    'login.missing': 'E-Mail oder Benutzername und Passwort eingeben.',
    'login.inactive': 'Das Konto ist noch nicht aktiv. Prüfe die E-Mail und gib den Code ein.',
    'login.failed': 'Anmeldung fehlgeschlagen. Prüfe die Angaben und versuche es erneut.',
    'login.user': 'E-Mail oder Benutzername',
    'login.password': 'Passwort',
    'login.remember': 'Angemeldet bleiben',
    'login.forgot': 'Passwort vergessen',
    'login.noAccount': 'Noch kein Konto?',
    'login.register': 'Konto erstellen',
  },
};

const CATEGORIES = {
  pl: {
    hairdresser: 'Fryzjer',
    doctor: 'Lekarz',
    beauty: 'Uroda i kosmetyka',
    spa: 'SPA i masaż',
    aesthetic: 'Medycyna estetyczna',
    massage: 'Masaż',
    fitness: 'Fitness',
    other: 'Inne',
  },
  en: {
    hairdresser: 'Hairdresser',
    doctor: 'Doctor',
    beauty: 'Beauty',
    spa: 'SPA & massage',
    aesthetic: 'Aesthetic medicine',
    massage: 'Massage',
    fitness: 'Fitness',
    other: 'Other',
  },
  de: {
    hairdresser: 'Friseur',
    doctor: 'Arzt',
    beauty: 'Beauty',
    spa: 'SPA & Massage',
    aesthetic: 'Ästhetische Medizin',
    massage: 'Massage',
    fitness: 'Fitness',
    other: 'Sonstiges',
  },
};

const COUNTS = {
  pl: {
    salon: ['salon', 'salony', 'salonów'],
    service: ['usługa', 'usługi', 'usług'],
    opinion: ['opinia', 'opinie', 'opinii'],
    firm: ['firma', 'firmy', 'firm'],
  },
  en: {
    salon: ['salon', 'salons'],
    service: ['service', 'services'],
    opinion: ['review', 'reviews'],
    firm: ['business', 'businesses'],
  },
  de: {
    salon: ['Salon', 'Salons'],
    service: ['Leistung', 'Leistungen'],
    opinion: ['Bewertung', 'Bewertungen'],
    firm: ['Unternehmen', 'Unternehmen'],
  },
};

const LANGUAGE_NAMES = { pl: 'Polski', en: 'English', de: 'Deutsch' };

export function localeSummary(language, currency) {
  const lang = normalizeLanguage(language) || 'pl';
  const money = normalizeCurrency(currency) || 'PLN';
  return `${LANGUAGE_NAMES[lang]} · ${money}`;
}

export function copy(language, key, vars) {
  const lang = normalizeLanguage(language) || 'pl';
  const table = STRINGS[lang] || STRINGS.pl;
  let value = table[key] || STRINGS.pl[key] || '';
  if (!value) return '';
  if (vars) {
    Object.entries(vars).forEach(([name, replacement]) => {
      value = value.replaceAll(`{${name}}`, String(replacement ?? ''));
    });
  }
  return value;
}

export function categoryName(language, value, fallback = '') {
  const lang = normalizeLanguage(language) || 'pl';
  const table = CATEGORIES[lang] || CATEGORIES.pl;
  if (value && table[value]) return table[value];
  return fallback || value || '';
}

export function countPhrase(language, count, kind) {
  const lang = normalizeLanguage(language) || 'pl';
  const forms = (COUNTS[lang] || COUNTS.pl)[kind] || COUNTS.pl.salon;
  const n = Number.isFinite(Number(count)) ? Math.abs(Math.floor(Number(count))) : 0;
  if (lang === 'pl') {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n === 1) return `1 ${forms[0]}`;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return `${n} ${forms[1]}`;
    return `${n} ${forms[2]}`;
  }
  return `${n} ${n === 1 ? forms[0] : forms[1]}`;
}

function fillText(node, language) {
  const key = node.getAttribute('data-i18n');
  if (!key) return;
  const vars = {
    net: node.getAttribute('data-net') || '',
    gross: node.getAttribute('data-gross') || '',
    days: node.getAttribute('data-trial-days') || '',
    name: node.getAttribute('data-name') || '',
    city: node.getAttribute('data-city') || '',
    count: node.getAttribute('data-count') || '',
  };
  const text = copy(language, key, vars);
  if (text) node.textContent = text;
}

export function applyDomLocale(root, language) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const lang = normalizeLanguage(language) || 'pl';
  root.querySelectorAll('[data-i18n]').forEach((node) => fillText(node, lang));
  root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    const key = node.getAttribute('data-i18n-placeholder');
    const text = key ? copy(lang, key) : '';
    if (text && 'placeholder' in node) node.placeholder = text;
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((node) => {
    const key = node.getAttribute('data-i18n-aria');
    const text = key ? copy(lang, key) : '';
    if (text) node.setAttribute('aria-label', text);
  });
  root.querySelectorAll('[data-category]').forEach((node) => {
    const label = node.querySelector?.('.cat-label');
    const value = node.getAttribute('data-category');
    if (label && value) label.textContent = categoryName(lang, value, label.textContent || '');
  });
  root.querySelectorAll('[data-count]').forEach((node) => {
    const kind = node.getAttribute('data-count-kind') || 'salon';
    const count = Number(node.getAttribute('data-count'));
    if (Number.isFinite(count)) node.textContent = countPhrase(lang, count, kind);
  });
  applyDocumentLanguage(lang);
}
