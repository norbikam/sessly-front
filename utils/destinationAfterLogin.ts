import { sanitizeInternalPath } from './safeUrl';

const GENERIC_HOMES = new Set(['/home', '/(tabs)', '/', '/index']);

export type LoginPlatform = 'web' | 'native';

/**
 * After a password or social login.
 * Clients land on the home screen. Salon accounts land in the panel,
 * unless the request already pointed at a specific in-app path.
 */
export function destinationAfterLogin(
  user: { role?: string | null },
  requested: string | null | undefined,
  platform: LoginPlatform,
): string {
  const role = user?.role || 'customer';
  const staff = role === 'staff';
  const business = role === 'business_owner' || staff;
  const panel = staff ? '/business/staff-home' : '/business';
  const clientHome = platform === 'web' ? '/home' : '/(tabs)';
  const safe = sanitizeInternalPath(requested || '');
  if (business) {
    if (safe && safe.startsWith('/business')) return safe;
    if (safe && !GENERIC_HOMES.has(safe)) return safe;
    return panel;
  }
  if (!safe || GENERIC_HOMES.has(safe)) return clientHome;
  return safe;
}
