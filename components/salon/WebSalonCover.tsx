import type { ReactNode } from 'react';

type Props = {
  uri: string | null;
  label: string;
  onOpen?: () => void;
};

/** Native cover stays in the salon screen. Web supplies the real cover. */
export function WebSalonCover(_props: Props): ReactNode {
  return null;
}
