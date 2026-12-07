/** Turn a picked file into a URL the cropper can decode, including iPhone HEIC. */
export async function loadCropSource(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  const heic = type.includes('heic') || type.includes('heif') || name.endsWith('.heic') || name.endsWith('.heif');
  if (!heic) return URL.createObjectURL(file);
  try {
    const converted = await decodeHeic(file);
    if (converted) return URL.createObjectURL(converted);
  } catch {
    /* Safari can paint HEIC in an img even when the converter is unavailable. */
  }
  return URL.createObjectURL(file);
}

async function decodeHeic(file: File): Promise<Blob | null> {
  const module = await import('heic2any');
  const convert = module.default;
  const result = await convert({ blob: file, toType: 'image/jpeg', quality: 0.92 });
  const blob = Array.isArray(result) ? result[0] : result;
  return blob instanceof Blob ? blob : null;
}

export function pickWebImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,.heic,.heif';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}
