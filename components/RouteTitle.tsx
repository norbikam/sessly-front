import { usePathname } from 'expo-router';
import { Seo } from './Seo';

const EXACT: Record<string, string> = {
  '/': 'Salony',
  '/(tabs)': 'Salony',
  '/login': 'Zaloguj się',
  '/register': 'Załóż konto',
  '/forgot-password': 'Odzyskaj hasło',
  '/verify-email': 'Potwierdź e-mail',
  '/verify-phone': 'Potwierdź telefon',
  '/map': 'Mapa',
  '/favorites': 'Ulubione',
  '/appointments': 'Wizyty',
  '/account': 'Konto',
  '/account/support': 'Pomoc i kontakt',
  '/account/preferences': 'Ustawienia',
  '/account/edit-profile': 'Edytuj profil',
  '/account/notifications': 'Powiadomienia',
  '/account/following': 'Obserwowane',
  '/account/legal': 'Dokumenty',
  '/account/privacy': 'Prywatność',
  '/account/change-password': 'Zmiana hasła',
  '/account/delete-account': 'Usuń konto',
  '/ranking': 'Jak działa kolejność wyników',
  '/cennik': 'Cennik',
  '/terms': 'Regulamin',
  '/privacy': 'Polityka prywatności',
  '/umowa-powierzenia': 'Umowa powierzenia',
  '/business/subscription': 'Subskrypcja',
  '/business/locations': 'Miejsca',
  '/business/add-location': 'Nowe miejsce',
  '/business/medical-credentials': 'Uprawnienia medyczne',
  '/business/schedule': 'Grafik',
  '/business/staff': 'Zespół',
  '/business/gallery': 'Galeria',
  '/business/manage-services': 'Usługi',
  '/business/service-form': 'Usługa',
  '/business/opening-hours': 'Godziny',
  '/business/edit-profile': 'Profil salonu',
  '/business/onboarding': 'Start salonu',
  '/business/categories': 'Kategorie',
  '/business/staff-home': 'Panel pracownika',
  '/business/staff-hours': 'Godziny pracownika',
  '/business/staff-stats': 'Statystyki',
};

export function RouteTitle() {
  const path = usePathname() || '/';
  const exact = EXACT[path];
  const title = exact
    || (path.startsWith('/business/') ? 'Salon' : null)
    || (path.startsWith('/appointment/') ? 'Wizyta' : null)
    || (path.startsWith('/category/') ? 'Kategoria' : null)
    || 'Sessly';
  return <Seo title={title} path={path} noindex={path.startsWith('/account') || path.startsWith('/business')} />;
}
