/** Website chrome. Injected only from the web layout. */
export const WEB_CSS = `
[data-testid="sessly-shell"] { font-family: Manrope, "Segoe UI", system-ui, sans-serif; color: #16141f; background: #f5f3f8; }
[data-testid="sessly-shell"] a { color: inherit; }
[data-testid="sessly-nav-toggle"] { display: none; }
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
  aspect-ratio: 16 / 7;
  max-height: 420px;
  min-height: 200px;
  border-radius: 20px;
  overflow: hidden;
  background: #e7e2ef;
  margin: 4px 0 16px;
}
@media (max-width: 800px) {
  .sessly-hero { aspect-ratio: 16 / 10; max-height: 280px; border-radius: 16px; }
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
  object-fit: contain;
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
