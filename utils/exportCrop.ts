import {
  COVER_EXPORT_HEIGHT,
  COVER_EXPORT_WIDTH,
  LOGO_EXPORT_SIZE,
  SALON_IMAGE_QUALITY,
} from '../constants/salonFrame';

export type PixelCrop = { x: number; y: number; width: number; height: number };

export async function exportCroppedImage(
  imageUrl: string,
  crop: PixelCrop,
  kind: 'cover' | 'logo',
): Promise<Blob> {
  const image = await loadImage(imageUrl);
  const width = kind === 'cover' ? COVER_EXPORT_WIDTH : LOGO_EXPORT_SIZE;
  const height = kind === 'cover' ? COVER_EXPORT_HEIGHT : LOGO_EXPORT_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  const webp = await canvasToBlob(canvas, 'image/webp', SALON_IMAGE_QUALITY);
  if (webp) return webp;
  const jpeg = await canvasToBlob(canvas, 'image/jpeg', SALON_IMAGE_QUALITY);
  if (jpeg) return jpeg;
  throw new Error('export');
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image'));
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
