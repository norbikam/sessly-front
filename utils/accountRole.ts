export function isTeamRole(role?: string | null) {
  return role === 'business_owner' || role === 'staff';
}

/** Where a signed-in account should land. Clients stay on search. */
export function panelHome(role?: string | null) {
  if (role === 'staff') return '/business/staff-home';
  if (role === 'business_owner') return '/business';
  return '/home';
}
