# Google sign-in and Sign in with Apple — owner setup

The Google Cloud project **Sessly** is already created. The consent screen is **External** and still **Testing**, so only the Google accounts listed as test users can finish sign-in. Client ids below are public (they ship in the app). There is no client secret in this repo.

`app.config.js` registers the iOS URL scheme `com.googleusercontent.apps.362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7` from the iOS client id. `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` overrides it. The website button still needs `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` at build time (already set on Vercel for production, preview, and development).

## Configured clients

| Client | ID |
| --- | --- |
| Web | `362980547577-14cofod96ufbi432555u691633gfvr51.apps.googleusercontent.com` |
| iOS (`com.sessly.app`) | `362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7.apps.googleusercontent.com` |
| Android, Play signing SHA-1 | `362980547577-lqci1pv6v6u3ff44eeb88il8d3tn9if9.apps.googleusercontent.com` |
| Android, previous key | `362980547577-td188g937iiaooanh2nkrj5r1rsqnvnb.apps.googleusercontent.com` |

iOS reversed URL scheme: `com.googleusercontent.apps.362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7`

Web JavaScript origins already include `https://sessly.pl`, `https://www.sessly.pl`, `http://localhost:8081`, `http://127.0.0.1:8081`, the `Update` branch alias, and `https://sessly-front-git-cursor-google-oauth-6aaf-norbikams-projects.vercel.app`.

## 1. Google Cloud project

1. Open https://console.cloud.google.com/ and create a project named **Sessly** (or pick the existing one).
2. APIs & Services → OAuth consent screen.
   - User type: **External**.
   - App name: **Sessly**
   - User support email: **support@sessly.pl**
   - App logo: optional. If you add one, Google reviews it.
   - Application home page: `https://sessly.pl`
   - Privacy policy: `https://sessly.pl/polityka-prywatnosci` (the consent screen uses this Polish URL; `https://sessly.pl/privacy` is the same document)
   - Terms of service: `https://sessly.pl/regulamin` (the consent screen uses this Polish URL; `https://sessly.pl/terms` is the same document)
   - Authorized domain: `sessly.pl`
   - Developer contact: your Google account email (the one that owns the Cloud project).
   - Scopes: leave the defaults. The button asks only for `openid`, `email`, and `profile`. Do not add extra Google APIs.
   - Test users: add your own Gmail while the app is in **Testing**.
3. Publish the consent screen (Testing → In production). `openid` / `email` / `profile` are not sensitive scopes, so this does not need a Google verification review. Until you publish, only the test users can sign in.

## 2. OAuth client ids

APIs & Services → Credentials → Create credentials → OAuth client ID. Create three clients. Copy each client id (they end in `.apps.googleusercontent.com`). You do **not** put the client secret in the app or in git. This API never uses a client secret; it checks the ID token signature.

### Web client

- Type: **Web application**
- Name: `Sessly web`
- Authorized JavaScript origins (exact strings, no path, no trailing slash):
  - `https://sessly.pl`
  - `https://www.sessly.pl`
  - `http://localhost:8081`
  - `http://127.0.0.1:8081`
- Authorized redirect URIs (exact strings, including the path, no trailing slash):
  - `https://sessly.pl/auth/google/callback`
  - `https://www.sessly.pl/auth/google/callback`
  - `https://sessly-front-git-update-norbikams-projects.vercel.app/auth/google/callback`
  - `http://localhost:8081/auth/google/callback`
  - `http://127.0.0.1:8081/auth/google/callback`
- iPhone Safari and other WebKit browsers cannot open the Google Identity Services popup: the tap hits Google's iframe and the popup never appears. Those browsers navigate to Google and come back to `/auth/google/callback` with the ID token in the URL fragment. Desktop Chromium still uses the popup, which does not need a redirect URI. The redirect URIs above are what the phone needs. A new Vercel preview host needs its own `https://<that-host>/auth/google/callback` before the phone can finish on that preview.
- Google's console does **not** accept a wildcard origin. A Vercel preview such as `https://sessly-front-abc123-norbikams-projects.vercel.app` will not work until you add that exact origin. The API already allows that preview host for CORS (`sessly-front-*-norbikams-projects.vercel.app`). Add a preview origin only when you need to click the button on that deploy. Production does not need it.

### iOS client

- Type: **iOS**
- Name: `Sessly iOS`
- Bundle ID: `com.sessly.app` (from `app.json` → `expo.ios.bundleIdentifier`)
- App Store ID and Team ID: optional until the app is in App Store Connect. You can add them later.

The live iOS client id is `362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7.apps.googleusercontent.com`. The URL scheme is the reversed prefix:

`com.googleusercontent.apps.362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7`

`app.config.js` registers that scheme on every native build. It prefers `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`, then `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, then the client id above. The value must start with `com.googleusercontent.apps.`.

### Android client

- Type: **Android**
- Name: `Sessly Android`
- Package name: `com.sessly.app` (from `app.json` → `expo.android.package`)
- SHA-1: add **both** of these, as two Android clients or two fingerprints if the console allows more than one on the same client:
  1. The EAS upload / development keystore. On your machine, in `sessly-front`: `npx eas credentials -p android` and copy the SHA-1 fingerprint.
  2. The **Play App Signing** certificate. Play Console → your app → Test and release → App signing → App signing key certificate → SHA-1. The build users install from Play is signed with this key, not the upload key. Without it, Google sign-in works in an internal EAS build and fails in the store build.

The Android client id is registered so Google will issue a token to that package. The token's audience is the **web** client id. The app sends `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` as `webClientId`. You do not put the Android client id in the binary.

## 3. Where each variable goes

Public client ids are safe to ship in the app. Set them in the host's env UI. The values for this project are in the table at the top.

### Vercel (sessly-front, Production, Preview, and Development)

Already set.

| Name | Value |
| --- | --- |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | `362980547577-14cofod96ufbi432555u691633gfvr51.apps.googleusercontent.com` |

Redeploy after saving. If this variable is missing, the site does not show the button. The Content-Security-Policy in `vercel.json` already allows `https://accounts.google.com` for script, style, frame, and connect. Do not remove those. Do not set `Cross-Origin-Opener-Policy: same-origin` on the site: that header breaks the desktop Google popup. The redirect flow does not need a popup or a COOP header.

### EAS (sessly-front, preview and production)

| Name | Value |
| --- | --- |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | `362980547577-14cofod96ufbi432555u691633gfvr51.apps.googleusercontent.com` (Android ID-token audience) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | `362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7.apps.googleusercontent.com` |
| `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` | optional; defaults to `com.googleusercontent.apps.362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7` |
| `EXPO_PUBLIC_APPLE_SIGNIN` | `1` — only after step 4 is done |

Then rebuild. Expo Go does not contain the Google native module, and its bundle id is not `com.sessly.app`, so Sign in with Apple cannot be verified against this API from Expo Go.

```bash
npx eas build --platform android --profile production
npx eas build --platform ios --profile production
```

A development client (`eas build --profile development`) is what you install when you want the buttons on a device during development.

### Render (sessly-b, the API)

Dashboard → sessly-b → Environment. No quotes, no spaces around the commas.

| Name | Value |
| --- | --- |
| `GOOGLE_OAUTH_CLIENT_IDS` | `362980547577-14cofod96ufbi432555u691633gfvr51.apps.googleusercontent.com,362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7.apps.googleusercontent.com,362980547577-lqci1pv6v6u3ff44eeb88il8d3tn9if9.apps.googleusercontent.com,362980547577-td188g937iiaooanh2nkrj5r1rsqnvnb.apps.googleusercontent.com` |
| `APPLE_BUNDLE_ID` | `com.sessly.app` |
| `APPLE_SERVICES_ID` | leave empty until you add Sign in with Apple on the web |

Android ID tokens use the **web** client id as `aud`. The two Android client ids are in the list so a token minted for either of them is still accepted. The API rejects a token whose `aud` is not in this list, and it rejects a token whose email is not verified.

Save. Render redeploys from `main` only after this pull request is merged. Run migrations on that deploy (`python manage.py migrate` is already in the Render build command).

## 4. Sign in with Apple (required on iOS)

App Store guideline 4.8: if the iOS app offers Google login, it must also offer Sign in with Apple. The iOS screen does that when `EXPO_PUBLIC_APPLE_SIGNIN=1`. The API route is `POST /api/users/apple/` (same handler as `POST /api/auth/apple/`).

1. https://developer.apple.com/account → Certificates, Identifiers & Profiles → Identifiers.
2. Open the App ID `com.sessly.app`. Enable **Sign in with Apple**. Save. Edit the provisioning profiles if Apple says they are out of date (EAS will refresh them on the next build if you let it manage credentials).
3. You do **not** create a Sign in with Apple key or a client secret for this integration. The API verifies the identity token against Apple's public keys at `https://appleid.apple.com/auth/keys`. A key is only needed if a server exchanges an authorization code, which this API does not do.
4. Set `APPLE_BUNDLE_ID=com.sessly.app` on Render and `EXPO_PUBLIC_APPLE_SIGNIN=1` on EAS, then run the iOS EAS build from step 3. The Expo config plugin adds the Sign in with Apple entitlement only when that flag is `1`. A build without it will not show the button and will not change the current App ID capability.
5. On a real iPhone (or a simulator signed into an Apple ID), the button says "Kontynuuj z Apple" when the phone language is Polish. The first success sends the name; later logins send only the Apple user id. The API keeps the account linked by that id.

A Services ID (`APPLE_SERVICES_ID`) is only for Sign in with Apple on the website. This release does not show Apple on sessly.pl. Leave the variable empty.

## 5. Check that it works

1. With the web client id on Vercel, open https://sessly.pl/login and https://sessly.pl/register. You should see the official Google button, "Kontynuuj z Google", under the password button. On register, the button is only on "Dla Klienta". "Dla Biznesu" explains that a salon account is created with the form.
2. A new Google user is asked to accept the regulamin before the account exists. After that they land on `/home`. An existing salon email lands on `/business` (staff on `/business/staff-home`). Google never creates a business account.
3. On the iOS build, Apple is above Google. On Android, only Google is shown.

Local web, from `sessly-front`:

```bash
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID npx expo start --web
```

`http://localhost:8081` must be an authorized JavaScript origin or Google shows an origin error in the button iframe.

## 6. Privacy policy — text to add separately

The legal pages are not changed in this pull request. Add the following to the privacy policy (section that lists sources of personal data), then publish a new version the same way as the other legal updates:

> Gdy logujesz się przez Google, Google Ireland Limited / Google LLC przekazuje nam: imię i nazwisko, adres e-mail oraz adres URL zdjęcia profilowego (avatar). Podstawa: art. 6 ust. 1 lit. b RODO (założenie i obsługa konta). Nie otrzymujemy ani nie zapisujemy hasła Google. Zapisujemy identyfikator konta Google (`sub`), aby rozpoznać Cię przy kolejnym logowaniu, oraz — jeżeli Google go przekazał — sam adres URL avatara. Pliku zdjęcia nie pobieramy na serwery Sessly.
>
> W aplikacji na iOS możesz też zalogować się przez Apple (Sign in with Apple). Apple przekazuje nam identyfikator konta, a przy pierwszym logowaniu także imię i adres e-mail albo adres ukryty („Ukryj mój e-mail”). Nie otrzymujemy hasła Apple. Te dane służą wyłącznie do utworzenia lub połączenia konta Sessly.

Also mention Google and Apple in the list of recipients, limited to the fact that the person authenticates on their page and we then receive the fields above. No other Google API (Calendar, Drive, contacts) is requested.
