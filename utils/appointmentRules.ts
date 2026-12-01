export type ChangeableAppointment = {
  status?: string | null;
  can_change?: boolean | null;
  change_blocked_reason?: string | null;
  change_min_hours?: number | null;
  start?: string | null;
};

export type ChangeDecision = {
  allowed: boolean;
  reason: string | null;
};

export function appointmentChangeDecision(
  appointment: ChangeableAppointment,
  now = new Date(),
): ChangeDecision {
  const status = appointment.status || '';
  if (status === 'cancelled' || status === 'completed') {
    return { allowed: false, reason: 'Tej wizyty nie można już zmienić.' };
  }
  if (typeof appointment.can_change === 'boolean') {
    return {
      allowed: appointment.can_change,
      reason: appointment.can_change
        ? null
        : appointment.change_blocked_reason
          || (appointment.change_min_hours
            ? `Zmiany możliwe najpóźniej ${appointment.change_min_hours} godz. przed wizytą.`
            : 'Salonu nie można już zmienić w tym terminie.'),
    };
  }
  const start = appointment.start ? new Date(appointment.start) : null;
  const future = Boolean(start && start.getTime() > now.getTime());
  const openStatus = status === 'confirmed' || status === 'pending' || status === 'proposed';
  return {
    allowed: future && openStatus,
    reason: future && openStatus ? null : 'Tej wizyty nie można już zmienić.',
  };
}

export function staffIdFromAppointment(appointment: {
  staff?: { id?: string } | string | null;
}): string | undefined {
  if (!appointment.staff) return undefined;
  if (typeof appointment.staff === 'string') return appointment.staff;
  return appointment.staff.id || undefined;
}

export function optionIdsFromAppointment(appointment: {
  service_option_id?: string | null;
  service_option_ids?: Array<string | null> | null;
}): Array<string | null> | undefined {
  if (appointment.service_option_ids?.length) return appointment.service_option_ids;
  if (appointment.service_option_id) return [appointment.service_option_id];
  return undefined;
}
