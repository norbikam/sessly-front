import React from 'react';
import { Switch, type SwitchProps } from 'react-native';

type Props = Pick<
  SwitchProps,
  'value' | 'onValueChange' | 'disabled' | 'trackColor' | 'thumbColor' | 'accessibilityLabel' | 'style'
>;

/** Platform switch on iOS and Android. The web file draws the track itself. */
export default function AppSwitch({
  value,
  onValueChange,
  disabled,
  trackColor,
  thumbColor,
  accessibilityLabel,
  style,
}: Props) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={trackColor}
      thumbColor={thumbColor}
      accessibilityLabel={accessibilityLabel}
      style={style}
    />
  );
}
