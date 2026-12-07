import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COVER_EXPORT_HEIGHT,
  COVER_EXPORT_WIDTH,
  LOGO_EXPORT_SIZE,
  SALON_COVER_RATIO,
  SALON_IMAGE_QUALITY,
} from '../constants/salonFrame';

test('cover export is exactly 3:2 and the logo export is square', () => {
  assert.equal(COVER_EXPORT_WIDTH / COVER_EXPORT_HEIGHT, SALON_COVER_RATIO);
  assert.equal(COVER_EXPORT_WIDTH / COVER_EXPORT_HEIGHT, 1.5);
  assert.equal(LOGO_EXPORT_SIZE, 800);
  assert.ok(SALON_IMAGE_QUALITY > 0.8 && SALON_IMAGE_QUALITY < 0.9);
});
