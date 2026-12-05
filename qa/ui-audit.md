# Web UI audit

Playwright WebKit at 390×844 (DPR 3) and 360×800, plus Chromium at 1440×900. Sessions are mocked. Production accounts were not used. Shots are in the audit artifact folder, named in the last column.

## What the pass found and what changed

- Privacy and other legal pages overflowed on a phone because long URLs did not wrap. The legal template now breaks those lines.
- Several forms used text fields under 16px, which makes iPhone Safari zoom on focus. Web inputs, text areas and selects are 16px.
- The staff form put imię and nazwisko in one row that stuck out of a 360px screen, and the salon name in the header did not wrap. The row wraps and the title can use the remaining width.
- The service list used a drag library that throws on the web (`_touchableNode.setAttribute`) and squeezed the service name into a narrow column. On the web the list is a normal column with up/down buttons. The name uses the full card width. Native still drags.
- The salon dashboard crashed when `top_services` was missing. It now treats that list as empty.
- The page shell uses `100dvh` so the iOS browser bar does not leave a gap.

## Not changed

- The privacy document still contains the placeholder `[DATA_PUBLIKACJI]`. That date is not in the repo, so it was not invented.
- Salon panel screens (calendar, hours, gallery) still use the existing panel layout inside the website header. They no longer overflow or crash in this pass. A full visual restyle of every panel screen was not part of the measured failures.
- Native tab bar already hides Szukaj, Mapa, Ulubione and Wizyty for a salon account. That file was left as it is.

The table below is the second pass, after the overflow and input-size fixes. Every row was ok on that pass. The service-name width was checked again after the card layout change (266px at 390).

| Route | State | Viewport | Status | Notes | Shot |
| --- | --- | --- | --- | --- | --- |
| `/` | guest | 390 | ok |  | guest-landing-390.png |
| `/dla-firm` | guest | 390 | ok |  | guest-dla-firm-390.png |
| `/privacy` | guest | 390 | ok |  | guest-privacy-390.png |
| `/terms` | guest | 390 | ok |  | guest-terms-390.png |
| `/cennik` | guest | 390 | ok |  | guest-cennik-390.png |
| `/ranking` | guest | 390 | ok |  | guest-ranking-390.png |
| `/usun-konto` | guest | 390 | ok |  | guest-usun-konto-390.png |
| `/umowa-powierzenia` | guest | 390 | ok |  | guest-umowa-powierzenia-390.png |
| `/login` | guest | 390 | ok |  | guest-login-390.png |
| `/register` | guest | 390 | ok |  | guest-register-390.png |
| `/forgot-password` | guest | 390 | ok |  | guest-forgot-password-390.png |
| `/home` | guest | 390 | ok |  | guest-home-390.png |
| `/map` | guest | 390 | ok |  | guest-map-390.png |
| `/category/beauty` | guest | 390 | ok |  | guest-category_beauty-390.png |
| `/business/cleomed` | guest | 390 | ok |  | guest-business_cleomed-390.png |
| `/home` | client | 390 | ok |  | client-home-390.png |
| `/map` | client | 390 | ok |  | client-map-390.png |
| `/favorites` | client | 390 | ok |  | client-favorites-390.png |
| `/appointments` | client | 390 | ok |  | client-appointments-390.png |
| `/account` | client | 390 | ok |  | client-account-390.png |
| `/account/preferences` | client | 390 | ok |  | client-account_preferences-390.png |
| `/account/notifications` | client | 390 | ok |  | client-account_notifications-390.png |
| `/account/edit-profile` | client | 390 | ok |  | client-account_edit-profile-390.png |
| `/account/change-password` | client | 390 | ok |  | client-account_change-password-390.png |
| `/account/privacy` | client | 390 | ok |  | client-account_privacy-390.png |
| `/account/support` | client | 390 | ok |  | client-account_support-390.png |
| `/account/following` | client | 390 | ok |  | client-account_following-390.png |
| `/account/legal` | client | 390 | ok |  | client-account_legal-390.png |
| `/account/delete-account` | client | 390 | ok |  | client-account_delete-account-390.png |
| `/notifications` | client | 390 | ok |  | client-notifications-390.png |
| `/business` | owner | 390 | ok |  | owner-business-390.png |
| `/business/schedule` | owner | 390 | ok |  | owner-business_schedule-390.png |
| `/business/manage-services` | owner | 390 | ok |  | owner-business_manage-services-390.png |
| `/business/staff` | owner | 390 | ok |  | owner-business_staff-390.png |
| `/business/subscription` | owner | 390 | ok |  | owner-business_subscription-390.png |
| `/business/opening-hours` | owner | 390 | ok |  | owner-business_opening-hours-390.png |
| `/business/locations` | owner | 390 | ok |  | owner-business_locations-390.png |
| `/business/gallery` | owner | 390 | ok |  | owner-business_gallery-390.png |
| `/business/edit-profile` | owner | 390 | ok |  | owner-business_edit-profile-390.png |
| `/business/categories` | owner | 390 | ok |  | owner-business_categories-390.png |
| `/business/service-form` | owner | 390 | ok |  | owner-business_service-form-390.png |
| `/business/add-location` | owner | 390 | ok |  | owner-business_add-location-390.png |
| `/` | guest | 360 | ok |  | guest-landing-360.png |
| `/dla-firm` | guest | 360 | ok |  | guest-dla-firm-360.png |
| `/privacy` | guest | 360 | ok |  | guest-privacy-360.png |
| `/terms` | guest | 360 | ok |  | guest-terms-360.png |
| `/cennik` | guest | 360 | ok |  | guest-cennik-360.png |
| `/ranking` | guest | 360 | ok |  | guest-ranking-360.png |
| `/usun-konto` | guest | 360 | ok |  | guest-usun-konto-360.png |
| `/umowa-powierzenia` | guest | 360 | ok |  | guest-umowa-powierzenia-360.png |
| `/login` | guest | 360 | ok |  | guest-login-360.png |
| `/register` | guest | 360 | ok |  | guest-register-360.png |
| `/forgot-password` | guest | 360 | ok |  | guest-forgot-password-360.png |
| `/home` | guest | 360 | ok |  | guest-home-360.png |
| `/map` | guest | 360 | ok |  | guest-map-360.png |
| `/category/beauty` | guest | 360 | ok |  | guest-category_beauty-360.png |
| `/business/cleomed` | guest | 360 | ok |  | guest-business_cleomed-360.png |
| `/home` | client | 360 | ok |  | client-home-360.png |
| `/map` | client | 360 | ok |  | client-map-360.png |
| `/favorites` | client | 360 | ok |  | client-favorites-360.png |
| `/appointments` | client | 360 | ok |  | client-appointments-360.png |
| `/account` | client | 360 | ok |  | client-account-360.png |
| `/account/preferences` | client | 360 | ok |  | client-account_preferences-360.png |
| `/account/notifications` | client | 360 | ok |  | client-account_notifications-360.png |
| `/account/edit-profile` | client | 360 | ok |  | client-account_edit-profile-360.png |
| `/account/change-password` | client | 360 | ok |  | client-account_change-password-360.png |
| `/account/privacy` | client | 360 | ok |  | client-account_privacy-360.png |
| `/account/support` | client | 360 | ok |  | client-account_support-360.png |
| `/account/following` | client | 360 | ok |  | client-account_following-360.png |
| `/account/legal` | client | 360 | ok |  | client-account_legal-360.png |
| `/account/delete-account` | client | 360 | ok |  | client-account_delete-account-360.png |
| `/notifications` | client | 360 | ok |  | client-notifications-360.png |
| `/business` | owner | 360 | ok |  | owner-business-360.png |
| `/business/schedule` | owner | 360 | ok |  | owner-business_schedule-360.png |
| `/business/manage-services` | owner | 360 | ok |  | owner-business_manage-services-360.png |
| `/business/staff` | owner | 360 | ok |  | owner-business_staff-360.png |
| `/business/subscription` | owner | 360 | ok |  | owner-business_subscription-360.png |
| `/business/opening-hours` | owner | 360 | ok |  | owner-business_opening-hours-360.png |
| `/business/locations` | owner | 360 | ok |  | owner-business_locations-360.png |
| `/business/gallery` | owner | 360 | ok |  | owner-business_gallery-360.png |
| `/business/edit-profile` | owner | 360 | ok |  | owner-business_edit-profile-360.png |
| `/business/categories` | owner | 360 | ok |  | owner-business_categories-360.png |
| `/business/service-form` | owner | 360 | ok |  | owner-business_service-form-360.png |
| `/business/add-location` | owner | 360 | ok |  | owner-business_add-location-360.png |
| `/` | guest | 1440 | ok |  | guest-landing-1440.png |
| `/dla-firm` | guest | 1440 | ok |  | guest-dla-firm-1440.png |
| `/privacy` | guest | 1440 | ok |  | guest-privacy-1440.png |
| `/terms` | guest | 1440 | ok |  | guest-terms-1440.png |
| `/cennik` | guest | 1440 | ok |  | guest-cennik-1440.png |
| `/ranking` | guest | 1440 | ok |  | guest-ranking-1440.png |
| `/usun-konto` | guest | 1440 | ok |  | guest-usun-konto-1440.png |
| `/umowa-powierzenia` | guest | 1440 | ok |  | guest-umowa-powierzenia-1440.png |
| `/login` | guest | 1440 | ok |  | guest-login-1440.png |
| `/register` | guest | 1440 | ok |  | guest-register-1440.png |
| `/forgot-password` | guest | 1440 | ok |  | guest-forgot-password-1440.png |
| `/home` | guest | 1440 | ok |  | guest-home-1440.png |
| `/map` | guest | 1440 | ok |  | guest-map-1440.png |
| `/category/beauty` | guest | 1440 | ok |  | guest-category_beauty-1440.png |
| `/business/cleomed` | guest | 1440 | ok |  | guest-business_cleomed-1440.png |
| `/home` | client | 1440 | ok |  | client-home-1440.png |
| `/map` | client | 1440 | ok |  | client-map-1440.png |
| `/favorites` | client | 1440 | ok |  | client-favorites-1440.png |
| `/appointments` | client | 1440 | ok |  | client-appointments-1440.png |
| `/account` | client | 1440 | ok |  | client-account-1440.png |
| `/account/preferences` | client | 1440 | ok |  | client-account_preferences-1440.png |
| `/account/notifications` | client | 1440 | ok |  | client-account_notifications-1440.png |
| `/account/edit-profile` | client | 1440 | ok |  | client-account_edit-profile-1440.png |
| `/account/change-password` | client | 1440 | ok |  | client-account_change-password-1440.png |
| `/account/privacy` | client | 1440 | ok |  | client-account_privacy-1440.png |
| `/account/support` | client | 1440 | ok |  | client-account_support-1440.png |
| `/account/following` | client | 1440 | ok |  | client-account_following-1440.png |
| `/account/legal` | client | 1440 | ok |  | client-account_legal-1440.png |
| `/account/delete-account` | client | 1440 | ok |  | client-account_delete-account-1440.png |
| `/notifications` | client | 1440 | ok |  | client-notifications-1440.png |
| `/business` | owner | 1440 | ok |  | owner-business-1440.png |
| `/business/schedule` | owner | 1440 | ok |  | owner-business_schedule-1440.png |
| `/business/manage-services` | owner | 1440 | ok |  | owner-business_manage-services-1440.png |
| `/business/staff` | owner | 1440 | ok |  | owner-business_staff-1440.png |
| `/business/subscription` | owner | 1440 | ok |  | owner-business_subscription-1440.png |
| `/business/opening-hours` | owner | 1440 | ok |  | owner-business_opening-hours-1440.png |
| `/business/locations` | owner | 1440 | ok |  | owner-business_locations-1440.png |
| `/business/gallery` | owner | 1440 | ok |  | owner-business_gallery-1440.png |
| `/business/edit-profile` | owner | 1440 | ok |  | owner-business_edit-profile-1440.png |
| `/business/categories` | owner | 1440 | ok |  | owner-business_categories-1440.png |
| `/business/service-form` | owner | 1440 | ok |  | owner-business_service-form-1440.png |
| `/business/add-location` | owner | 1440 | ok |  | owner-business_add-location-1440.png |
