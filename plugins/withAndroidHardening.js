/**
 * Release manifest hardening. Does not set android:debuggable —
 * debug builds still get that from the Gradle debug variant, and a
 * hardcoded true/false in the manifest fights the build type.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const BLOCKED = new Set([
  'android.permission.CAMERA',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_AUDIO',
  'android.permission.RECORD_AUDIO',
  'android.permission.SYSTEM_ALERT_WINDOW',
]);

function withAndroidHardening(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const application = manifest.application && manifest.application[0];
    if (application) {
      application.$['android:allowBackup'] = 'false';
      application.$['android:usesCleartextTraffic'] = 'false';
      delete application.$['android:debuggable'];
    }

    if (Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = manifest['uses-permission'].filter((entry) => {
        const name = entry?.$?.['android:name'];
        return !BLOCKED.has(name);
      });
    }

    return config;
  });
}

module.exports = withAndroidHardening;
