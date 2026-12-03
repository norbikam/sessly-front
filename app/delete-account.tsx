import { Redirect } from 'expo-router';

/** Public alias required alongside /usun-konto. The in-app flow stays at /account/delete-account. */
export default function DeleteAccountAlias() {
  return <Redirect href="/usun-konto" />;
}
