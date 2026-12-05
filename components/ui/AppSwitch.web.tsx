import type { SwitchProps } from 'react-native';

const TRACK_W = 51;
const TRACK_H = 31;
const THUMB = 27;
const PAD = 2;

type Props = Pick<
  SwitchProps,
  'value' | 'onValueChange' | 'disabled' | 'accessibilityLabel'
>;

/** Visible track on the web. Native keeps the platform switch. */
export default function AppSwitch({
  value = false,
  onValueChange,
  disabled,
  accessibilityLabel,
}: Props) {
  const on = Boolean(value);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={accessibilityLabel}
      disabled={disabled}
      onClick={() => { if (!disabled) onValueChange?.(!on); }}
      style={{
        width: TRACK_W,
        height: TRACK_H,
        borderRadius: TRACK_H / 2,
        border: 0,
        padding: 0,
        position: 'relative',
        flexShrink: 0,
        backgroundColor: on ? '#6d28d9' : '#E5E5EA',
        transition: 'background-color 180ms ease',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: PAD,
          left: on ? TRACK_W - THUMB - PAD : PAD,
          width: THUMB,
          height: THUMB,
          borderRadius: THUMB / 2,
          backgroundColor: '#fff',
          boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
          transition: 'left 180ms ease',
        }}
      />
    </button>
  );
}
