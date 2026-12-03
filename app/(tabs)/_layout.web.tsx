import { Slot } from 'expo-router';

/** Website routes have no bottom tab bar. Native keeps `(tabs)/_layout.tsx`. */
export default function WebTabsLayout() {
  return <Slot />;
}
