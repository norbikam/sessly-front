import { useEffect, useState } from 'react';
import { Dimensions } from 'react-native';
import { Breakpoints } from '../constants/designTokens';

export type ScreenSize = 'mobile' | 'tablet' | 'desktop' | 'wide';

const SERVER_WIDTH = 390;

/**
 * Server HTML and the first client render both use 390px. The real width
 * is applied after mount, so hydration does not throw React #418.
 */
export function useViewportWidth() {
  const [width, setWidth] = useState(SERVER_WIDTH);
  useEffect(() => {
    const read = () => setWidth(Dimensions.get('window').width || SERVER_WIDTH);
    read();
    const subscription = Dimensions.addEventListener('change', read);
    return () => subscription.remove();
  }, []);
  return width;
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
