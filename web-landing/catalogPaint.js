/**
 * Fields that change a painted salon card. Signed photo URLs rotate even
 * when the slug list does not, so a slug-only comparison leaves the expired
 * image in the DOM and the letter placeholder on screen.
 */
const PAINT_FIELDS = [
  'slug',
  'cover',
  'logo',
  'name',
  'city',
  'address',
  'category',
  'category_label',
  'description',
  'services_count',
  'rating_avg',
  'rating_count',
];

export function catalogPaintKey(list) {
  const rows = Array.isArray(list) ? list : [];
  return rows.map((item) => PAINT_FIELDS.map((field) => {
    const value = item?.[field];
    return value == null ? '' : String(value);
  }).join('\u0001')).join('\n');
}

export function catalogNeedsRepaint(previous, next) {
  return catalogPaintKey(previous) !== catalogPaintKey(next);
}
