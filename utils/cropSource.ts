/** Native picks go through the system editor. The web file has the real helpers. */
export async function loadCropSource(_file: File): Promise<string> {
  return '';
}

export function pickWebImageFile(): Promise<File | null> {
  return Promise.resolve(null);
}
