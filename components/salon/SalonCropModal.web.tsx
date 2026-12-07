import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import Cropper, { type Area } from 'react-easy-crop';
import type { UploadAsset } from '../../api/business';
import { SALON_COVER_RATIO } from '../../constants/salonFrame';
import { exportCroppedImage } from '../../utils/exportCrop';
import type { CropKind } from './SalonCropModal';

type Props = {
  source: string;
  kind: CropKind;
  onCancel: () => void;
  onDone: (asset: UploadAsset) => void;
};

export function SalonCropModal({ source, kind, onCancel, onDone }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pixels, setPixels] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const aspect = kind === 'cover' ? SALON_COVER_RATIO : 1;

  const onCropComplete = useCallback((_area: Area, next: Area) => {
    setPixels(next);
  }, []);

  const apply = async () => {
    if (!pixels) return;
    setBusy(true);
    setError('');
    try {
      const blob = await exportCroppedImage(source, pixels, kind);
      const mime = blob.type || 'image/jpeg';
      const ext = mime.includes('webp') ? 'webp' : 'jpg';
      const fileName = kind === 'cover' ? `cover.${ext}` : `logo.${ext}`;
      onDone({
        uri: URL.createObjectURL(blob),
        fileName,
        mimeType: mime,
      });
    } catch {
      setError('Nie udało się przyciąć zdjęcia. Wybierz JPG, PNG, WebP albo HEIC.');
      setBusy(false);
    }
  };

  const frame = kind === 'cover'
    ? { width: 168, height: 112, radius: 12 }
    : { width: 96, height: 96, radius: 48 };

  return createPortal(
    <div>
    <style>{CROPPER_CSS}</style>
    <div
      data-testid="salon-crop"
      role="dialog"
      aria-modal="true"
      aria-label={kind === 'cover' ? 'Kadr zdjęcia salonu' : 'Kadr logo'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(18, 12, 32, 0.72)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: 12,
      }}
    >
      <div style={{
        width: 'min(560px, 100%)',
        background: '#fff',
        borderRadius: 20,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxHeight: '100%',
      }}>
        <div>
          <strong style={{ fontSize: 18 }}>{kind === 'cover' ? 'Kadr 3:2' : 'Kadr 1:1'}</strong>
          <p style={{ margin: '4px 0 0', color: '#3f3a4c', fontWeight: 600 }}>
            {kind === 'cover'
              ? 'Ten sam wycinek zobaczą klienci na karcie i na wizytówce.'
              : 'Logo jest kwadratem przy nazwie salonu.'}
          </p>
        </div>
        <div data-testid="crop-stage" style={{ position: 'relative', width: '100%', height: 320, background: '#16141f', borderRadius: 16, overflow: 'hidden', touchAction: 'none' }}>
          <Cropper
            image={source}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            objectFit="contain"
            cropShape={kind === 'logo' ? 'round' : 'rect'}
            showGrid={kind === 'cover'}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
          Powiększenie
          <input
            data-testid="crop-zoom"
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            style={{ flex: 1 }}
          />
        </label>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#6d28d9', marginBottom: 6 }}>
              {kind === 'cover' ? 'Karta i wizytówka' : 'Logo'}
            </div>
            <div style={{
              width: frame.width,
              height: frame.height,
              borderRadius: frame.radius,
              overflow: 'hidden',
              background: '#e6ebef',
              position: 'relative',
            }}>
              <CropPreview source={source} pixels={pixels} width={frame.width} height={frame.height} radius={frame.radius} />
            </div>
          </div>
        </div>
        {error ? <p style={{ margin: 0, color: '#9f1239', fontWeight: 700 }}>{error}</p> : null}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onCancel} style={buttonStyle(false)} data-testid="crop-cancel">Anuluj</button>
          <button type="button" onClick={() => { void apply(); }} disabled={busy || !pixels} style={buttonStyle(true)} data-testid="crop-apply">
            {busy ? 'Przycinam…' : 'Użyj tego kadru'}
          </button>
        </div>
      </div>
    </div>
    </div>,
    document.body,
  );
}

const CROPPER_CSS = `
.reactEasyCrop_Container{position:absolute;inset:0;overflow:hidden;user-select:none;touch-action:none;cursor:move;display:flex;justify-content:center;align-items:center}
.reactEasyCrop_Image,.reactEasyCrop_Video{will-change:transform;max-width:unset}
.reactEasyCrop_Contain{max-width:100%;max-height:100%;margin:auto;position:absolute;inset:0}
.reactEasyCrop_Cover_Horizontal{width:100%;height:auto}
.reactEasyCrop_Cover_Vertical{width:auto;height:100%}
.reactEasyCrop_CropArea{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid rgba(255,255,255,.5);box-sizing:border-box;box-shadow:0 0 0 9999em;color:rgba(0,0,0,.5);overflow:hidden}
.reactEasyCrop_CropAreaRound{border-radius:50%}
.reactEasyCrop_CropAreaGrid::before{content:' ';box-sizing:border-box;position:absolute;border:1px solid rgba(255,255,255,.5);top:0;bottom:0;left:33.33%;right:33.33%;border-top:0;border-bottom:0}
.reactEasyCrop_CropAreaGrid::after{content:' ';box-sizing:border-box;position:absolute;border:1px solid rgba(255,255,255,.5);top:33.33%;bottom:33.33%;left:0;right:0;border-left:0;border-right:0}
`;

function CropPreview({
  source, pixels, width, height, radius,
}: { source: string; pixels: Area | null; width: number; height: number; radius: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !pixels || pixels.width <= 0 || pixels.height <= 0) return;
    const image = new Image();
    image.onload = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, width, height);
    };
    image.src = source;
  }, [source, pixels, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{ width, height, borderRadius: radius, display: 'block' }} />;
}

function buttonStyle(primary: boolean): CSSProperties {
  return {
    minHeight: 44,
    padding: '0 16px',
    borderRadius: 12,
    border: 0,
    fontWeight: 800,
    cursor: 'pointer',
    background: primary ? '#6d28d9' : '#f3eefe',
    color: primary ? '#fff' : '#4c1d95',
  };
}
