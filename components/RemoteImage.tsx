import { Image, type ImageProps } from 'expo-image';

/**
 * Photos, logos and avatars come from R2 as signed URLs that last 24 hours.
 * Memory cache only: a disk entry would keep serving the signed object
 * after the link dies, or pile up a new file for every signature.
 */
export function RemoteImage(props: ImageProps) {
  return <Image {...props} cachePolicy="memory" />;
}
