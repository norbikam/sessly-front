type Props = {
  disabled?: boolean;
  onCredential: (idToken: string, nonce: string, name?: { firstName?: string | null; lastName?: string | null }) => void;
  onError: (message: string) => void;
};

/** Sign in with Apple is an iOS requirement (App Store 4.8). The web build has no button. */
export function AppleSignInSlot(_props: Props) {
  return null;
}
