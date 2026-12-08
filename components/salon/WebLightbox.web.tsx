import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../../contexts/LocaleContext';
import type { LightboxImage } from './lightboxTypes';

type Props = {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
  onReport?: (image: LightboxImage) => void;
};

export function WebLightbox({ images, index, onClose, onIndex, onReport }: Props) {
  const { t } = useLocale();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const originX = useRef<number | null>(null);
  const open = index != null && images.length > 0;
  const image = open ? images[Math.min(index, images.length - 1)] : null;

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onIndex((index + 1) % images.length);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onIndex((index - 1 + images.length) % images.length);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      restoreRef.current?.focus?.();
    };
  }, [open, index, images.length, onClose, onIndex]);

  if (!open || !image || typeof document === 'undefined') return null;

  const shift = (delta: number) => onIndex((index + delta + images.length) % images.length);

  return createPortal(
    <div
      className="sessly-lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div className="sessly-lightbox-panel" onClick={(event) => event.stopPropagation()}>
        <p id={titleId} className="sessly-lightbox-title">
          {image.label || 'Podgląd zdjęcia'}
          {images.length > 1 ? <span>{` ${index + 1} z ${images.length}`}</span> : null}
        </p>
        <button ref={closeRef} type="button" className="sessly-lightbox-close" onClick={onClose}>
          Zamknij
        </button>
        {images.length > 1 ? (
          <button type="button" className="sessly-lightbox-prev" onClick={() => shift(-1)} aria-label="Poprzednie zdjęcie">
            ‹
          </button>
        ) : null}
        <img
          src={image.url}
          alt={image.label || 'Powiększone zdjęcie'}
          onPointerDown={(event) => {
            originX.current = event.clientX;
          }}
          onPointerUp={(event) => {
            if (originX.current == null || images.length < 2) return;
            const delta = event.clientX - originX.current;
            originX.current = null;
            if (delta > 48) shift(-1);
            else if (delta < -48) shift(1);
          }}
        />
        {images.length > 1 ? (
          <button type="button" className="sessly-lightbox-next" onClick={() => shift(1)} aria-label="Następne zdjęcie">
            ›
          </button>
        ) : null}
        {onReport ? (
          <button type="button" className="sessly-lightbox-report" onClick={() => onReport(image)}>
            {t('business.report')}
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
