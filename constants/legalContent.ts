/**
 * Single in-app source for Regulamin and Polityka.
 * Cennik, umowa powierzenia and ranking text live in constants/legalVersions.ts
 * (PRICING_DOCUMENT, DPA_DOCUMENT, RANKING_BODY) — replace those strings only.
 * Version sent to the API: terms_v2.0.
 */
export { PRICING_DOCUMENT, DPA_DOCUMENT, RANKING_BODY, TERMS_VERSION } from './legalVersions';

export const LEGAL_UPDATED = '1 grudnia 2026 r.';

export const TERMS_TITLE = 'Regulamin Aplikacji Sessly dla Klientów';
export const PRIVACY_TITLE = 'Polityka prywatności Sessly';

export const TERMS_BODY = `Ostatnia aktualizacja: ${LEGAL_UPDATED}

I. Definicje

1. Aplikacja / System — oprogramowanie i serwis Sessly dla Klientów (aplikacje mobilne iOS/Android oraz wersja webowa pod adresem https://sessly.pl) wraz z powiązanym API, umożliwiające wyszukiwanie Salonów oraz dokonywanie Rezerwacji.
2. DSA — Rozporządzenie Parlamentu Europejskiego i Rady (UE) 2022/2065 z dnia 19 października 2022 r. w sprawie jednolitego rynku usług cyfrowych (akt o usługach cyfrowych).
3. Klient — osoba fizyczna, która najpóźniej w momencie założenia Konta ukończyła 16 lat, albo osoba prawna / jednostka organizacyjna nieposiadająca osobowości prawnej, korzystająca z Aplikacji w celu rezerwacji Usług Salonu. Osoby poniżej 18. roku życia korzystają z Aplikacji za zgodą rodzica lub opiekuna prawnego w zakresie wymaganym przepisami.
4. Konto — indywidualne konto użytkownika w Systemie, umożliwiające korzystanie z funkcji Aplikacji po zalogowaniu.
5. Operator Płatności — podmiot świadczący usługi płatnicze w ramach płatności w Aplikacji: Stripe Payments Europe, Ltd. (lub inny wskazany w procesie płatności).
6. Regulamin — niniejszy regulamin Aplikacji dla Klientów.
7. Rejestracja — proces założenia Konta, którego obligatoryjnym elementem jest akceptacja Regulaminu oraz zapoznanie się z Polityką prywatności.
8. Rezerwacja — żądanie lub potwierdzone umówienie Usługi Salonu za pośrednictwem Aplikacji, ze wskazaniem terminu (daty i godziny) oraz wybranej usługi.
9. RODO — Rozporządzenie Parlamentu Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. (ogólne rozporządzenie o ochronie danych).
10. Salon / Usługodawca — przedsiębiorca prowadzący lokal lub działalność usługową (m.in. fryzjerstwo, barber, kosmetyka, wellness), który korzysta z narzędzi Sessly do przyjmowania Rezerwacji i prezentacji oferty.
11. Sessly — SESSLY spółka z ograniczoną odpowiedzialnością z siedzibą w Słupsku, ul. Wileńska 39 Box 99, 76-200 Słupsk, NIP 8393264130, REGON 544267740, KRS 0001228185.
12. Umowa o Korzystanie z Systemu — umowa między Sessly a Klientem, zawierana w sposób opisany w Regulaminie, której przedmiotem jest świadczenie Usług Sessly.
13. Usługa Salonu — usługa oferowana przez Salon za pośrednictwem Systemu (np. strzyżenie, zabieg beauty), wykonywana przez Salon, nie przez Sessly.
14. Usługi Sessly — usługi elektroniczne świadczone przez Sessly na rzecz Klienta (dostęp do Konta, wyszukiwarka, Rezerwacje, powiadomienia, opinie, płatności zaliczek gdy włączone).
15. Użytkownik — Klient lub Salon.

II. Postanowienia wstępne. Punkt kontaktowy

1. Regulamin określa zasady świadczenia usług drogą elektroniczną przez Sessly za pośrednictwem Systemu, w szczególności zasady korzystania z Aplikacji przez Klientów oraz dokonywania Rezerwacji.
2. Klient może kontaktować się z Sessly:
   a) pocztą elektroniczną: support@sessly.pl;
   b) listownie: SESSLY sp. z o.o., ul. Wileńska 39 Box 99, 76-200 Słupsk.
3. Organy państw członkowskich, Komisja Europejska oraz Rada Usług Cyfrowych mogą kontaktować się z Sessly w języku polskim lub angielskim na adres support@sessly.pl (pojedynczy punkt kontaktowy w rozumieniu DSA).

III. Rodzaje i zakres Usług Sessly

1. Sessly udziela Klientom dostępu do Systemu umożliwiającego nawiązanie kontaktu z Salonem w celu zawierania umów o świadczenie Usług Salonu oraz dokonywania Rezerwacji.
2. Sessly nie jest stroną umów pomiędzy Klientem a Salonem i nie świadczy Usług Salonu (m.in. fryzjerskich, kosmetycznych, medycznych). Odpowiedzialność za wykonanie Usługi Salonu ponosi Salon.
3. W ramach Umowy o Korzystanie z Systemu Sessly świadczy m.in.: umożliwienie korzystania z Konta; wyszukiwanie i przeglądanie Salonów oraz ich oferty; dokonywanie Rezerwacji; gdy funkcja jest włączona — płatność zaliczki / przedpłaty na rzecz Salonu za pośrednictwem Operatora Płatności; powiadomienia i przypomnienia o Rezerwacjach (e-mail / push / w Aplikacji); możliwość publikowania opinii o Salonach (gdy funkcja jest dostępna).
4. Dostępne funkcje, wygląd Aplikacji oraz kanały rezerwacji mogą ulegać zmianom techniczno-operacyjnym; taka zmiana nie stanowi sama w sobie zmiany Umowy o Korzystanie z Systemu.
5. Sessly nie pobiera od Klientów opłaty abonamentowej za korzystanie z Aplikacji. Opłaty mogą wynikać wyłącznie z Usług Salonu, zaliczek lub innych warunków wskazanych przed Rezerwacją.
6. Elementy graficzne, oprogramowanie, bazy danych i układ Systemu podlegają ochronie prawnej.

IV. Umowa o Korzystanie z Systemu. Odstąpienie i rozwiązanie

1. Umowa o Korzystanie z Systemu zostaje zawarta z chwilą akceptacji Regulaminu w procesie Rejestracji i jest zawierana na czas nieokreślony.
2. Dostęp do pełnych funkcji Systemu Klient uzyskuje po skutecznej Rejestracji (oraz — w zakresie wymaganym przez System — po potwierdzeniu adresu e-mail) i zalogowaniu.
3. Sessly udziela Klientowi nieodpłatnej, niewyłącznej, niezbywalnej licencji na korzystanie z Systemu wyłącznie zgodnie z jego przeznaczeniem (wyświetlanie w przeglądarce / instalacja aplikacji mobilnej). Klientowi nie przysługują prawa do kodu źródłowego ani inne prawa własności intelektualnej ponad wynikające z Regulaminu.
4. Klient będący konsumentem może odstąpić od Umowy o Korzystanie z Systemu w terminie 14 dni od jej zawarcia bez podania przyczyny, składając oświadczenie e-mailem na support@sessly.pl lub listownie na adres Sessly. Odstąpienie dotyczy umowy z Sessly o dostęp do Systemu — nie uchyla automatycznie skutków już zawartych umów z Salonem ani dokonanych płatności zaliczek (te regulują pkt VII oraz zasady Salonu / Operatora Płatności).
5. Klient może w każdym czasie rozwiązać Umowę o Korzystanie z Systemu poprzez usunięcie Konta w Aplikacji lub żądanie usunięcia skierowane na support@sessly.pl.
6. Sessly może wypowiedzieć Umowę z zachowaniem 14-dniowego okresu wypowiedzenia (e-mail na adres Konta) albo ze skutkiem natychmiastowym w razie naruszenia Regulaminu, nadużyć, zagrożenia bezpieczeństwa lub obowiązku prawnego.
7. Usunięcie lub zablokowanie Konta nie wpływa na uprawnienia i obowiązki wynikające z już wykonanych lub trwających Rezerwacji wobec Salonów, o ile przepisy nie stanowią inaczej.

V. Dane Klientów. Obowiązki Klientów

1. W procesie Rejestracji i Rezerwacji oznaczone są dane niezbędne do założenia Konta lub dokonania Rezerwacji (w szczególności e-mail, hasło, imię, numer telefonu). Podanie danych jest dobrowolne, lecz niezbędne do świadczenia Usług Sessly.
2. Klient zobowiązuje się podawać dane prawdziwe, kompletne i aktualne oraz chronić dane logowania.
3. Na jeden adres e-mail / jeden numer telefonu powinno przypadać jedno Konto Klienta. Sessly może zablokować konta założone z naruszeniem tej zasady.
4. Klient zobowiązuje się w szczególności do: przestrzegania Regulaminu i prawa; nieumieszczania w Systemie Treści Niedozwolonych (bezprawnych, obraźliwych, wprowadzających w błąd, naruszających dobra osobiste lub prawa osób trzecich itd.); niewprowadzania do Systemu danych szczególnych kategorii (art. 9 RODO), o ile Sessly tego wyraźnie nie wymaga; nieudostępniania Konta osobom trzecim; niewykorzystywania danych innych Użytkowników poza korzystaniem z Systemu zgodnie z przeznaczeniem; niekopiowania ani nieodtwarzania Systemu poza zakresem udzielonej licencji.
5. W razie naruszenia obowiązków Sessly może: czasowo zablokować Konto, trwale je usunąć, usunąć Treści Niedozwolone lub rozwiązać Umowę ze skutkiem natychmiastowym.
6. Z chwilą zamieszczenia treści (w tym opinii) w Systemie Klient udziela Sessly niewyłącznej, nieodpłatnej, nieograniczonej terytorialnie licencji na korzystanie z tych treści w celu działania, promocji i archiwizacji Systemu, na polach eksploatacji obejmujących utrwalanie, zwielokrotnianie i publiczne udostępnianie w Internecie (w tym w Aplikacji). Licencja nie wygasa automatycznie z chwilą usunięcia Konta w zakresie niezbędnym do zachowania historii opinii widocznych dla innych Użytkowników — z zastrzeżeniem praw wynikających z RODO.

VI. Uprawnienia i odpowiedzialność Sessly

1. Sessly nie ponosi odpowiedzialności za: autentyczność i kompletność danych zamieszczonych przez Użytkowników; niewykonanie lub nienależyte wykonanie Usługi Salonu oraz spory między Klientem a Salonem; szkody spowodowane przez Użytkowników lub osoby trzecie, za które Sessly nie odpowiada; skutki zablokowania lub usunięcia Konta w związku z naruszeniem Regulaminu.
2. Sessly odpowiada za zgodność Usług Sessly z Regulaminem w zakresie wynikającym z powszechnie obowiązujących przepisów, w tym przepisów o ochronie konsumentów.
3. Sessly może czasowo wyłączyć lub ograniczyć System w celu naprawy, modernizacji lub ze względu na siłę wyższą / awarie dostawców.
4. Zgodnie z art. 6 DSA Sessly nie ponosi odpowiedzialności za treści przechowywane na żądanie Użytkownika (np. opinie), jeżeli nie ma wiedzy o ich nielegalnym charakterze albo po uzyskaniu takiej wiedzy niezwłocznie uniemożliwi dostęp do tych treści.
5. Podział ról: Sessly udostępnia System (kontakt, Rezerwacje, powiadomienia, ewentualne płatności zaliczek); Salon wykonuje Usługę Salonu, rozpatruje reklamacje dotyczące tej usługi i umożliwia skorzystanie z praw konsumenta wobec Salonu.

VII. Usługi Salonu. Rezerwacje. Anulowanie. Płatności

1. Klient składa żądanie Rezerwacji w Systemie. Do zawarcia umowy między Klientem a Salonem o wykonanie Usługi Salonu dochodzi z chwilą potwierdzenia Rezerwacji przez Salon (automatycznie lub ręcznie), o ile System i ustawienia Salonu tak przewidują. Do potwierdzenia Rezerwacja może mieć status oczekującej.
2. Klient otrzymuje potwierdzenie lub zmianę statusu Rezerwacji w Aplikacji oraz — w miarę dostępności — e-mailem / powiadomieniem push.
3. Warunki Usługi Salonu (cena, czas trwania, wymagania, regulamin lokalu) mogą wynikać z informacji Salonu w Systemie oraz przepisów o prawach konsumenta.
4. Salon może uzależnić potwierdzenie Rezerwacji od zaliczki / przedpłaty. Informacja o obowiązku i skutkach płatności jest prezentowana przed finalizacją Rezerwacji. Płatność realizuje Operator Płatności; Sessly nie przechowuje pełnych danych kart płatniczych.
5. Anulowanie lub zmiana terminu przez Klienta:
   a) bezpłatnie, jeżeli nastąpi najpóźniej w dniu poprzedzającym dzień wizyty (przed północą dnia poprzedzającego rozpoczęcie wizyty) oraz z zachowaniem limitu technicznego Systemu (zwykle nie mniej niż ok. 24 godziny przed startem wizyty);
   b) w dniu wizyty anulowanie lub zmiana może wiązać się z kosztami, potrąceniem lub brakiem zwrotu zaliczki — według zasad Salonu oraz warunków wskazanych przy Rezerwacji / płatności.
6. Zwroty zaliczek — według zasad Salonu, momentu anulowania oraz polityki Operatora Płatności. Sessly nie gwarantuje zwrotu w każdym przypadku anulowania w dniu wizyty lub no-show.
7. No-show, spóźnienia oraz jakość Usługi Salonu leżą w relacji Klient–Salon.
8. Główne czynniki wpływające na kolejność wyświetlania Salonów w wyszukiwarce to m.in.: lokalizacja / odległość, dostępność terminów, kategoria usług, oceny i popularność. Klient może zawęzić wyniki filtrami. Parametry mogą się zmieniać wraz z rozwojem Systemu.

VIII. Reklamacje dotyczące Usług Salonu

1. Reklamacje dotyczące wykonania, jakości lub ceny Usługi Salonu Klient kieruje bezpośrednio do Salonu.
2. Sessly może pomóc w kontakcie technicznym (support@sessly.pl), lecz nie rozstrzyga sporu merytorycznego o Usługę Salonu, o ile przepisy nie stanowią inaczej.

IX. Opinie

1. Klient może publikować opinie wyłącznie na podstawie rzeczywistego doświadczenia związanego z Rezerwacją / wizytą, o ile System na to pozwala.
2. Zakazane są opinie fałszywe, kupione, naruszające prawo lub dobre obyczaje.
3. Sessly może moderować, ukrywać lub usuwać opinie naruszające Regulamin oraz — w trybie DSA — treści nielegalne po uzyskaniu wiarygodnej wiedzy o ich charakterze.

X. Wymagania techniczne

1. Do korzystania z Aplikacji potrzebne jest urządzenie z aktualnym systemem iOS/Android lub przeglądarką wspierającą wersję webową, dostęp do Internetu oraz — w przypadku powiadomień push — wyrażenie stosownych zgód systemowych.
2. Sessly nie gwarantuje działania na wszystkich urządzeniach ani przy każdej konfiguracji sieci.

XI. Reklamacje dotyczące Systemu. Zgłoszenia treści

1. Reklamacje dotyczące działania Aplikacji / Usług Sessly: support@sessly.pl. W zgłoszeniu należy podać opis problemu i dane kontaktowe.
2. Sessly rozpatruje reklamacje bez zbędnej zwłoki, zwykle w terminie do 14 dni.
3. Zgłoszenia dotyczące Treści Niedozwolonych lub nielegalnych: support@sessly.pl (można wskazać URL / lokalizację treści i uzasadnienie).

XII. Dane osobowe

Zasady przetwarzania danych osobowych określa Polityka prywatności dostępna pod adresem https://sessly.pl/privacy.

XIII. Postanowienia końcowe

1. Sessly może zmienić Regulamin z ważnych powodów (zmiana prawa, bezpieczeństwo, rozwój usług, zmiany dostawców). O istotnych zmianach poinformujemy w Aplikacji lub e-mailem z odpowiednim wyprzedzeniem, o ile przepisy nie stanowią inaczej.
2. W sprawach nieuregulowanych stosuje się prawo polskie. W sporach z konsumentami zastosowanie mają bezwzględnie obowiązujące przepisy o ochronie konsumentów; konsument może skorzystać z pozasądowych sposobów rozstrzygania sporów (w tym platformy ODR UE), o ile są dostępne.
3. Jeżeli którekolwiek postanowienie Regulaminu okaże się nieważne, pozostałe zachowują moc.
4. Regulamin wchodzi w życie z dniem publikacji pod adresem https://sessly.pl/terms.`;

export const PRIVACY_BODY = `Ostatnia aktualizacja: ${LEGAL_UPDATED}

Niniejsza Polityka prywatności zawiera informacje o przetwarzaniu danych osobowych przez SESSLY spółkę z ograniczoną odpowiedzialnością z siedzibą w Słupsku, ul. Wileńska 39 Box 99, 76-200 Słupsk, NIP 8393264130, REGON 544267740, KRS 0001228185 (dalej: „Sessly”, „Administrator” lub „my”) w zakresie, w jakim Sessly przetwarza dane jako administrator w rozumieniu art. 4 pkt 7 RODO (Rozporządzenie Parlamentu Europejskiego i Rady (UE) 2016/679).

Kontakt w sprawach RODO / prywatności: support@sessly.pl
Adres korespondencyjny: jak powyżej.
Inspektor Ochrony Danych (IOD): Spółka nie wyznaczyła IOD (nie jest to obowiązkowe w każdej organizacji). Sprawy dotyczące danych osobowych kieruj na support@sessly.pl.

I. Ogólne informacje

1. Sessly przywiązuje wagę do ochrony prywatności Użytkowników Aplikacji (https://sessly.pl oraz aplikacje mobilne).
2. Klient powinien aktualizować dane na Koncie.
3. Jeśli dokonasz Rezerwacji u Salonu, Sessly udostępni Salonowi Twoje dane w zakresie niezbędnym do realizacji wizyty (np. imię, telefon, e-mail, treść / termin Rezerwacji). Salon przetwarza wtedy te dane jako odrębny administrator w celu wykonania umowy o świadczenie Usługi Salonu i samodzielnie odpowiada za to przetwarzanie.
4. Salon może poprosić Cię o dodatkowe zgody (np. marketing własne) — wtedy administratorem tych celów jest Salon, a Sessly co najwyżej udostępnia narzędzia techniczne.
5. Po Rezerwacji możesz otrzymywać potwierdzenia i przypomnienia (e-mail / push / w Aplikacji). Są to komunikaty związane z umową / Rezerwacją, nie marketing.
6. Marketing Sessly (jeśli włączony) wymaga zgody lub innej podstawy zgodnej z prawem; możesz cofnąć zgodę w każdej chwili.

II. Jakie dane przetwarzamy

1. Konto: e-mail, login, hasło (hash), imię i nazwisko, numer telefonu, status weryfikacji e-mail / telefonu, ustawienia preferencji.
2. Rezerwacje: termin, usługa, lokal, status, notatki, dane gościa (gdy dotyczy), historia zmian / anulowań.
3. Dane Salonów (B2B): NIP, nazwa firmy, adres rozliczeniowy, dane lokalu, logo, galeria, godziny, usługi, personel, ustawienia zaliczek.
4. Płatności: kwoty, statusy, identyfikatory transakcji / sesji u Operatora Płatności (Stripe). Pełne dane karty przetwarza Operator — nie Sessly.
5. Techniczne i bezpieczeństwo: tokeny push, język / waluta, logi diagnostyczne i błędy (np. Sentry), identyfikatory urządzenia / sesji w zakresie niezbędnym do działania i ochrony Systemu.
6. Lokalizacja: tylko gdy wyrazisz zgodę (mapa / okolica / sortowanie odległości).
7. Opinie i treści zamieszczone przez Ciebie w Aplikacji.
8. Korespondencja ze wsparciem (support).

III. Cele i podstawy prawne

• Założenie i prowadzenie Konta, świadczenie Aplikacji — art. 6 ust. 1 lit. b RODO (umowa)
• Rezerwacje, powiadomienia o wizytach, kontakt z Salonem — lit. b; udostępnienie Salonowi — lit. b / f
• Zaliczki / płatności, rozliczenia, reklamacje płatności — lit. b oraz lit. c (obowiązki prawne)
• Bezpieczeństwo, przeciwdziałanie nadużyciom, logi — lit. f (prawnie uzasadniony interes)
• Obsługa zgłoszeń, reklamacji Systemu — lit. b / f / c
• Statystyka i rozwój produktu (gdy możliwe w formie zagregowanej / zminimalizowanej) — lit. f
• Marketing Sessly (gdy włączony) — lit. a (zgoda) lub lit. f — zgodnie z komunikatem w Aplikacji
• Wypełnianie obowiązków prawnych (np. rachunkowość, DSA) — lit. c

Prawnie uzasadniony interes Sessly obejmuje m.in. zapewnienie bezpieczeństwa platformy, obsługę Użytkowników oraz dochodzenie / obronę roszczeń. Przysługuje Ci prawo sprzeciwu (art. 21 RODO) — w granicach przepisów.

IV. Odbiorcy danych

1. Salony — w zakresie niezbędnym do Rezerwacji i wizyty (odrębni administratorzy).
2. Podmioty przetwarzające (procesorzy) działający na zlecenie Sessly, w szczególności: Vercel (frontend), Render (API), Neon Postgres (baza), Resend (poczta), Expo / Apple / Google (push), Stripe (płatności), Sentry (błędy, gdy włączony).
3. Dostawcy mogą przetwarzać dane poza EOG — wtedy stosujemy odpowiednie zabezpieczenia (np. standardowe klauzule umowne), o ile jest to wymagane.
4. Organy publiczne — gdy wymaga tego prawo.

V. Okres przechowywania

1. Konto — do usunięcia przez Użytkownika lub do ok. 3 lat nieaktywności, potem anonimizacja / usunięcie, o ile prawo nie wymaga dłużej.
2. Rezerwacje i rozliczenia — zwykle do 6 lat (roszczenia, obowiązki księgowe), potem ograniczenie lub anonimizacja.
3. Logi techniczne — zwykle do 90 dni, dłużej wyłącznie przy wyjaśnianiu incydentu.
4. Zgody marketingowe — do cofnięcia lub usunięcia konta.
5. Korespondencja support — zwykle do 3 lat od zakończenia sprawy.

VI. Twoje prawa

Przysługuje Ci prawo do: dostępu, sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia danych, sprzeciwu, cofnięcia zgody (gdy przetwarzanie oparte na zgodzie) oraz skargi do Prezesa UODO (ul. Stawki 2, 00-193 Warszawa, https://uodo.gov.pl).

Usunięcie konta: w Aplikacji wybierz Konto → Usuń konto (wymagane hasło) albo wyślij wiadomość z adresu e-mail konta na support@sessly.pl z tematem „Usunięcie konta”. Instrukcja: https://sessly.pl/usun-konto.
Usunięcie Konta nie zawsze oznacza natychmiastowe usunięcie wszystkich danych (np. rozliczenia, obowiązki prawne, dane u Salonu jako odrębnego administratora).

VII. Pliki cookie i technologie podobne

W wersji webowej stosujemy: pliki niezbędne (sesja, bezpieczeństwo, preferencje) — bez nich Aplikacja może nie działać; ewentualnie analityczne / marketingowe — tylko jeśli je włączymy i poinformujemy / uzyskamy zgodę zgodnie z przepisami.

VIII. Bezpieczeństwo

Stosujemy środki organizacyjne i techniczne adekwatne do ryzyka (m.in. HTTPS, kontrola dostępu, hashowanie haseł). Żaden system nie gwarantuje całkowitego bezpieczeństwa — o podejrzeniu naruszenia Konta poinformuj support@sessly.pl.

IX. Dzieci

Aplikacja jest przeznaczona dla osób, które ukończyły 16 lat. Nie świadczymy usług świadomie młodszym użytkownikom. W razie stwierdzenia takiego Konta możemy je usunąć.

X. Zmiany Polityki

Politykę możemy aktualizować. O istotnych zmianach poinformujemy w Aplikacji lub e-mailem. Aktualna wersja jest zawsze dostępna pod adresem https://sessly.pl/privacy.`;
