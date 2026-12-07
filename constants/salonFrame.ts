/**
 * Booksy (booksy.com/pl-pl, measured Dec 2026) frames the photo a business
 * sets as 3:2: search cards use `aspect-3/2`, and the phone hero does too.
 * Both use object-fit: cover and object-position: 50% 50%.
 * The desktop hero switches to `md:aspect-auto` and lands near 1.6, so the
 * crop changes with the window. Sessly keeps 3:2 at every width.
 * Gallery thumbs on Booksy are 1:1. Logos and staff avatars are 1:1 circles.
 */
export const SALON_COVER_RATIO = 3 / 2;
export const SALON_LOGO_RATIO = 1;

/** Exact 3:2, about 1600px wide. */
export const COVER_EXPORT_WIDTH = 1602;
export const COVER_EXPORT_HEIGHT = 1068;
export const LOGO_EXPORT_SIZE = 800;
export const SALON_IMAGE_QUALITY = 0.85;
