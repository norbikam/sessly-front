# Dokumenty prawne Sessly

Treści robocze (nie zastępują opinii prawnika):

| Plik | URL w produkcji |
|------|-----------------|
| `PRIVACY.pl.md` | https://sessly.pl/privacy |
| `TERMS.pl.md` | https://sessly.pl/terms |

Publiczna instrukcja usunięcia konta (Google Play) jest w `web-landing/usun-konto.html` i wychodzi na https://sessly.pl/usun-konto. Adres `/delete-account` przekierowuje na tę samą stronę. W aplikacji ten sam tekst jest na trasie `/usun-konto`.

W aplikacji Expo te same treści są w:

- `sessly-front/constants/legalContent.ts`
- ekrany: `/privacy`, `/terms`, `/usun-konto` oraz skrót w `/account/legal`

Po zmianie markdown zsynchronizuj też `legalContent.ts` (lub poproś agenta).
