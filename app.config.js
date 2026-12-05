/**
 * Dynamic Expo config — EAS project id + RevenueCat keys (no Google Maps).
 * Map tiles: OpenStreetMap via OsmMapView (free). Geocoding: Nominatim on API.
 * Uses static app.json values via the `config` argument (SDK 58 / expo-doctor).
 */
// Public OAuth client id (not a secret). Env overrides this for a different iOS client.
const GOOGLE_IOS_CLIENT_ID =
  '362980547577-k3vkcfcjec7e2dn0f0uqcpeupnlf7fu7.apps.googleusercontent.com';

/** 123-abc.apps.googleusercontent.com -> com.googleusercontent.apps.123-abc */
function googleIosUrlScheme() {
  const explicit = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME || '';
  if (explicit.startsWith('com.googleusercontent.apps.')) return explicit;
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || GOOGLE_IOS_CLIENT_ID;
  const suffix = '.apps.googleusercontent.com';
  if (!clientId.endsWith(suffix)) return '';
  const prefix = clientId.slice(0, -suffix.length);
  if (!prefix || /[^A-Za-z0-9.-]/.test(prefix)) return '';
  return `com.googleusercontent.apps.${prefix}`;
}

function hasPlugin(plugins, name) {
  return plugins.some((plugin) => plugin === name || (Array.isArray(plugin) && plugin[0] === name));
}

module.exports = ({ config }) => {
  const easProjectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    process.env.EAS_PROJECT_ID ||
    config.extra?.eas?.projectId ||
    '';

  const plugins = [...(config.plugins || [])];
  const iosScheme = googleIosUrlScheme();
  // Bare plugin enables the Firebase path and breaks the build. Only add it with a scheme.
  if (iosScheme && !hasPlugin(plugins, '@react-native-google-signin/google-signin')) {
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: iosScheme },
    ]);
  }
  const appleSignIn = process.env.EXPO_PUBLIC_APPLE_SIGNIN === '1';
  if (appleSignIn && !hasPlugin(plugins, 'expo-apple-authentication')) {
    plugins.push('expo-apple-authentication');
  }

  return {
    ...config,
    plugins,
    ios: {
      ...(config.ios || {}),
      ...(appleSignIn ? { usesAppleSignIn: true } : {}),
    },
    extra: {
      ...(config.extra || {}),
      eas: {
        ...(config.extra?.eas || {}),
        projectId: easProjectId,
      },
      revenueCatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '',
      revenueCatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '',
    },
  };
};
