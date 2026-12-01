import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';
import { Breakpoints } from '../constants/designTokens';

export type ScreenSize = 'mobile' | 'tablet' | 'desktop' | 'wide';

const SERVER_WIDTH = 390;

function subscribe(onStoreChange: () => void) {
  const subscription = Dimensions.addEventListener('change', onStoreChange);
  return () => subscription.remove();
}

/**
 * Server and the first client render share one width so static HTML matches
 * hydration (React error #418). The real viewport is applied after mount.
 */
export function useViewportWidth() {
  return useSyncExternalStore(
    subscribe,
    () => Dimensions.get('window').width || SERVER_WIDTH,
    () => SERVER_WIDTH,
  );
}

export const useResponsive = () => {
  const width = useViewportWidth();

  const getScreenSize = (): ScreenSize => {
    if (width < Breakpoints.tablet) return 'mobile';
    if (width < Breakpoints.desktop) return 'tablet';
    if (width < Breakpoints.wide) return 'desktop';
    return 'wide';
  };

  const screenSize = getScreenSize();
  const isDesktopUp = width >= Breakpoints.desktop;

  return {
    screenSize,
    width,
    isMobile: screenSize === 'mobile',
    isTablet: screenSize === 'tablet',
    isDesktop: screenSize === 'desktop',
    isWide: screenSize === 'wide',
    isTabletUp: width >= Breakpoints.tablet,
    isDesktopUp,
    whenMobile: (mobileValue: unknown, otherValue: unknown = null) =>
      screenSize === 'mobile' ? mobileValue : otherValue,
    whenTablet: (tabletValue: unknown, otherValue: unknown = null) =>
      screenSize === 'tablet' ? tabletValue : otherValue,
    whenDesktop: (desktopValue: unknown, otherValue: unknown = null) =>
      isDesktopUp ? desktopValue : otherValue,
    whenWide: (wideValue: unknown, otherValue: unknown = null) =>
      screenSize === 'wide' ? wideValue : otherValue,
  };
};
