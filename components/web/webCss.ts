import { WEB_PAGE_BACKGROUND } from '../../constants/webPaper';

/** Website chrome. Injected only from the web layout. */
export const WEB_CSS = `
/* Expo's static shell sets html/body/#root to height 100% and overflow hidden,
   which clips every page and swallows the wheel. The document itself scrolls. */
html, body {
  height: auto !important;
  min-height: 100%;
  /* overflow other than visible on these boxes disables position: sticky
     for every header nested inside the app shell. */
  overflow-x: visible !important;
  overflow-y: visible !important;
}
html { scrollbar-gutter: stable; }
html.sessly-menu-open,
html.sessly-menu-open body {
  overflow: hidden !important;
}
#root {
  height: auto !important;
  min-height: 100%;
  overflow: visible !important;
  display: block !important;
}
[data-testid="sessly-shell"] {
  min-height: 100dvh !important;
  font-family: Manrope, "Manrope Fallback", "Segoe UI", system-ui, sans-serif;
  color: #16141f;
  background: ${WEB_PAGE_BACKGROUND};
  height: auto !important;
  overflow: visible !important;
  display: flex !important;
  flex-direction: column !important;
  -webkit-font-smoothing: antialiased;
}
[data-testid="sessly-shell"] * {
  font-family: Manrope, "Manrope Fallback", "Segoe UI", system-ui, sans-serif !important;
}
/* iOS Safari zooms a focused field when its text is under 16px. */
[data-testid="sessly-shell"] input,
[data-testid="sessly-shell"] textarea,
[data-testid="sessly-shell"] select {
  font-size: 16px !important;
}
/* Icon glyphs live in their own families. The rule above would paint them as empty boxes. */
[data-testid="sessly-shell"] [style*="material"] { font-family: material !important; }
[data-testid="sessly-shell"] [style*="material-community"] { font-family: material-community !important; }
[data-testid="sessly-shell"] [style*="ionicons"] { font-family: ionicons !important; }
[data-testid="sessly-shell"] [style*="feather"] { font-family: feather !important; }
[data-testid="sessly-shell"] [style*="FontAwesome"] { font-family: FontAwesome !important; }
[data-testid="sessly-shell"] [style*="anticon"] { font-family: anticon !important; }
[data-testid="sessly-shell"] [style*="entypo"] { font-family: entypo !important; }
[data-testid="sessly-shell"] [style*="evilicons"] { font-family: evilicons !important; }
[data-testid="sessly-shell"] [style*="Fontisto"] { font-family: Fontisto !important; }
[data-testid="sessly-shell"] [style*="foundation"] { font-family: foundation !important; }
[data-testid="sessly-shell"] [style*="octicons"] { font-family: octicons !important; }
[data-testid="sessly-shell"] [style*="simple-line-icons"] { font-family: simple-line-icons !important; }
[data-testid="sessly-shell"] [style*="zocial"] { font-family: zocial !important; }
.sessly-frame,
[data-testid="sessly-header-inner"],
[data-testid="sessly-main"],
[data-testid="sessly-footer-grid"] {
  width: min(1180px, 100%) !important;
  max-width: 1180px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
  box-sizing: border-box !important;
}
[data-testid="sessly-nav-drawer"] > .sessly-frame {
  width: 100% !important;
  max-width: none !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
[data-testid="sessly-nav-drawer"] .sessly-drawer-link {
  border-radius: 0 !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
  width: 100% !important;
  box-sizing: border-box !important;
}
[data-testid="sessly-nav-drawer"] .sessly-drawer-link:hover,
[data-testid="sessly-nav-drawer"] .sessly-drawer-link:focus-visible,
[data-testid="sessly-nav-drawer"] a.sessly-link-on,
[data-testid="sessly-nav-drawer"] a.sessly-link-on:hover,
[data-testid="sessly-nav-drawer"] a.sessly-link-on:focus,
[data-testid="sessly-nav-drawer"] a.sessly-link-on:active {
  border-radius: 0 !important;
  background: #f3eefe !important;
}
[data-testid="sessly-header"] {
  position: sticky !important;
  top: 0 !important;
  z-index: 30 !important;
  background: #fff !important;
}
html.sessly-menu-open [data-testid="sessly-shell"] {
  position: relative !important;
  z-index: 70 !important;
}
html.sessly-menu-open [data-testid="sessly-header"] {
  position: fixed !important;
  left: 0 !important;
  right: 0 !important;
  z-index: 70 !important;
  height: 100dvh !important;
  max-height: 100dvh !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  overscroll-behavior: none;
  background: #fff !important;
}
[data-testid="email-verification-banner"] {
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  overflow-wrap: anywhere;
}
[data-testid="email-verification-banner"] input {
  min-width: 0 !important;
  max-width: 100% !important;
}
html.sessly-menu-open [data-testid="sessly-nav-drawer"] {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  max-height: calc(100dvh - 64px) !important;
  overflow-y: auto !important;
  overscroll-behavior: contain !important;
  background: #fff !important;
}
[data-testid="sessly-main"] {
  flex: 1 0 auto !important;
}
/* react-native-web atomic classes for position:absolute and inset 0.
   The navigator uses them until JS runs, which lifts the map caption onto the footer. */
[data-testid="sessly-main"] .r-u8s1d.r-1p0dtai.r-1d2f490.r-zchlnj.r-ipm5af {
  position: relative !important;
  top: auto !important;
  right: auto !important;
  bottom: auto !important;
  left: auto !important;
  height: auto !important;
  flex: none !important;
}
[data-testid="sessly-settings"] a,
[data-testid="sessly-settings"] [role="button"] {
  display: flex !important;
  width: 100% !important;
  align-self: stretch !important;
  text-decoration: none !important;
  box-sizing: border-box;
}
[data-testid="sessly-settings-row"]:hover { background: #f7f4fc; }
[data-testid="sessly-settings-row"]:active { background: #efeaf8; }
[data-testid="sessly-appointments"] > a,
[data-testid="sessly-notifications"] [role="button"]:not([data-testid="sessly-notifications-mark-all"]) {
  display: flex !important;
  flex-direction: column !important;
  align-items: stretch !important;
  width: 100% !important;
  align-self: stretch !important;
  text-decoration: none !important;
  color: inherit !important;
  box-sizing: border-box;
}
[data-testid="sessly-appointment-filters"] {
  position: sticky;
  top: 65px;
  z-index: 5;
  background: ${WEB_PAGE_BACKGROUND};
  overflow: visible;
}
[data-testid="sessly-appointment-name"] {
  display: -webkit-box !important;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden !important;
  white-space: normal !important;
}
[data-testid="sessly-map-frame"] {
  height: 420px !important;
  min-height: 420px !important;
  flex-shrink: 0 !important;
}
[data-testid="sessly-footer"] {
  position: static !important;
  z-index: auto !important;
  clear: both;
  margin-top: auto !important;
  flex-shrink: 0 !important;
  width: 100%;
}
[data-testid="sessly-footer-grid"] {
  display: grid !important;
  grid-template-columns: 1fr;
  gap: 20px;
  align-items: start;
}
@media (min-width: 768px) {
  [data-testid="sessly-footer-grid"] { grid-template-columns: 1fr 1fr; }
}
[data-testid="sessly-footer-note"],
[data-testid="sessly-footer-copy"],
[data-testid="sessly-footer-legal"] {
  width: min(1180px, 100%) !important;
  max-width: 1180px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
  box-sizing: border-box !important;
  overflow-wrap: break-word;
}
[data-testid="sessly-footer-copy"] a {
  color: #8b849c !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  min-height: 0 !important;
}
[data-testid="sessly-footer-note"] a {
  display: inline !important;
  min-height: 0 !important;
  height: auto !important;
  font-size: 13px !important;
  font-weight: 800 !important;
  color: #16141f !important;
}
[data-testid="sessly-shell"] a { color: inherit; text-decoration: none; }
a.sessly-footer-link,
a.sessly-footer-fine {
  font-weight: 800;
  color: inherit;
  text-decoration: none;
}
a.sessly-footer-link { font-size: 15px; min-height: 32px; display: inline-flex; align-items: center; }
a.sessly-footer-fine { font-size: 12px; font-weight: 700; color: #5c5670; }
[data-testid="sessly-shell"] a.sessly-cta,
[data-testid="sessly-shell"] a.sessly-cta:link,
[data-testid="sessly-shell"] a.sessly-cta:visited,
[data-testid="sessly-shell"] a.sessly-cta:hover,
[data-testid="sessly-shell"] a.sessly-cta:focus,
[data-testid="sessly-shell"] a.sessly-cta:active,
[data-testid="sessly-shell"] a.sessly-drawer-cta,
[data-testid="sessly-shell"] a.sessly-drawer-cta:link,
[data-testid="sessly-shell"] a.sessly-drawer-cta:visited,
[data-testid="sessly-shell"] a.sessly-drawer-cta:hover,
[data-testid="sessly-shell"] a.sessly-drawer-cta:focus,
[data-testid="sessly-shell"] a.sessly-drawer-cta:active {
  color: #fff !important;
  background: #6d28d9 !important;
}
[data-testid="sessly-shell"] a.sessly-cta:hover,
[data-testid="sessly-shell"] a.sessly-cta:focus,
[data-testid="sessly-shell"] a.sessly-drawer-cta:hover,
[data-testid="sessly-shell"] a.sessly-drawer-cta:focus {
  background: #4c1d95 !important;
}
[data-testid="sessly-shell"] a.sessly-link-on,
[data-testid="sessly-shell"] a.sessly-link-on:link,
[data-testid="sessly-shell"] a.sessly-link-on:visited,
[data-testid="sessly-shell"] a.sessly-link-on:hover,
[data-testid="sessly-shell"] a.sessly-link-on:focus,
[data-testid="sessly-shell"] a.sessly-link-on:active {
  color: #4c1d95 !important;
  background: #f3eefe !important;
}
[data-testid="sessly-nav-toggle"] { display: none; }
a[aria-label="Sessly, strona główna"] {
  display: inline-flex !important;
  flex-direction: row !important;
  align-items: center !important;
  gap: 8px !important;
  height: 44px;
}
[data-testid="sessly-nav-wide"] {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}
[data-testid="sessly-nav-wide"] a:not(.sessly-menu-link),
[data-testid="sessly-account"] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 44px !important;
  line-height: 1 !important;
}
/* Account menu rows stay full width. The rule above centers nav links only. */
[data-testid="sessly-nav-wide"] .sessly-menu-link {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  align-self: stretch !important;
  width: 100% !important;
  height: auto !important;
  min-height: 44px !important;
  box-sizing: border-box !important;
  padding: 0 14px !important;
  text-align: left !important;
  line-height: 1 !important;
}
[data-testid="sessly-nav-wide"] .sessly-menu-danger {
  justify-content: flex-end !important;
  text-align: right !important;
  color: #9f1239 !important;
}
[data-testid="salon-card-grid"] {
  width: 100%;
  max-width: 360px;
}
[data-testid="salon-card-grid"] [data-testid="salon-media"] {
  width: 100%;
  height: auto !important;
  max-height: none !important;
  aspect-ratio: 3 / 2 !important;
  overflow: hidden;
}
[data-testid="salon-card-feature"] {
  width: 100%;
  max-height: none;
}
[data-testid="salon-card-feature"] > a {
  display: flex !important;
  flex-direction: row !important;
  align-items: stretch !important;
  width: 100%;
  min-height: 280px;
}
[data-testid="salon-card-feature"] [data-testid="salon-media"] {
  width: 54% !important;
  max-width: 54%;
  flex: none !important;
  height: auto !important;
  max-height: none !important;
  aspect-ratio: 3 / 2 !important;
}
[data-testid="salon-card-feature"] [data-testid="salon-body"] {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 28px 24px;
}
[data-testid="salon-media"] img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
@media (max-width: 767px) {
  [data-testid="salon-card-feature"] > a { flex-direction: column !important; min-height: 0; }
  [data-testid="salon-card-feature"] [data-testid="salon-media"] {
    width: 100% !important;
    max-width: 100%;
    height: auto !important;
    max-height: none !important;
    aspect-ratio: 3 / 2 !important;
  }
}
@media (max-width: 860px) {
  [data-testid="sessly-nav-wide"] { display: none !important; }
  [data-testid="sessly-nav-toggle"] { display: flex !important; }
}
@media (min-width: 861px) {
  [data-testid="sessly-nav-drawer"] { display: none !important; }
}
.sessly-hero {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  max-height: none;
  border-radius: 20px;
  overflow: hidden;
  background: #e7e2ef;
  margin: 4px 0 16px;
}
@media (max-width: 800px) {
  .sessly-hero { border-radius: 16px; }
}
.sessly-hero-blur {
  position: absolute;
  inset: -24px;
  width: calc(100% + 48px);
  height: calc(100% + 48px);
  object-fit: cover;
  filter: blur(22px);
  transform: scale(1.06);
}
.sessly-hero-hit {
  position: absolute;
  inset: 0;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: zoom-in;
}
.sessly-hero-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.sessly-hero-empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 3rem;
  font-weight: 800;
  color: #6d28d9;
}
.sessly-lightbox {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(18, 12, 32, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.sessly-lightbox-panel {
  position: relative;
  width: min(1080px, 100%);
  max-height: calc(100vh - 40px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.sessly-lightbox-panel img {
  max-width: 100%;
  max-height: calc(100vh - 140px);
  object-fit: contain;
  background: #1a1328;
  border-radius: 12px;
  touch-action: pan-y;
}
.sessly-lightbox-title {
  margin: 0;
  color: #fff;
  font-weight: 800;
  text-align: center;
}
.sessly-lightbox-title span { font-weight: 600; opacity: 0.8; }
.sessly-lightbox-close,
.sessly-lightbox-report,
.sessly-lightbox-prev,
.sessly-lightbox-next {
  border: 0;
  border-radius: 999px;
  min-height: 44px;
  min-width: 44px;
  font-weight: 800;
  cursor: pointer;
  background: #fff;
  color: #16141f;
}
.sessly-lightbox-close { position: absolute; top: 0; right: 0; padding: 0 16px; }
.sessly-lightbox-report { padding: 0 16px; color: #6d28d9; }
.sessly-lightbox-prev,
.sessly-lightbox-next {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  font-size: 1.6rem;
}
.sessly-lightbox-prev { left: 0; }
.sessly-lightbox-next { right: 0; }
@media (max-width: 700px) {
  .sessly-lightbox-prev { left: 4px; }
  .sessly-lightbox-next { right: 4px; }
}
`;
