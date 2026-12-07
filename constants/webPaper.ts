import { Platform } from 'react-native';

/** Website page color. The shell, navigator, and full-screen fills share it. */
export const WEB_PAGE_BACKGROUND = '#f5f3f8';

/** Native keeps its own screen fill. On the website that fill would sit inside the page. */
export function pageFill(nativeFill: string): string {
  return Platform.OS === 'web' ? WEB_PAGE_BACKGROUND : nativeFill;
}
