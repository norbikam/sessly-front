import { Redirect } from 'expo-router';

/** WebKit and iOS Safari return here in the browser. The native apps use the Google SDK. */
export default function GoogleCallbackNative() {
  return <Redirect href="/login" />;
}
