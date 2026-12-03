import type { ReactNode } from 'react';
import type { LightboxImage } from './lightboxTypes';

export type { LightboxImage } from './lightboxTypes';

type Props = {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
  onReport?: (image: LightboxImage) => void;
};

/** Native screens keep their own preview. This stub is the non-web module. */
export function WebLightbox(_props: Props): ReactNode {
  return null;
}
