import type { UploadAsset } from '../../api/business';

export type CropKind = 'cover' | 'logo';

type Props = {
  source: string;
  kind: CropKind;
  onCancel: () => void;
  onDone: (asset: UploadAsset) => void;
};

/**
 * Native keeps the system photo editor (allowsEditing + aspect).
 * The web file supplies drag, zoom and the 3:2 / 1:1 export.
 */
export function SalonCropModal(_props: Props) {
  return null;
}
