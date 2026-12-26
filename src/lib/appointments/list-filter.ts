import type { AppointmentStatus } from './convert';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

/** The status chosen on the appointments list. An unknown or empty value means every status. */
export function appointmentStatusFilter(search: string): '' | AppointmentStatus {
	const value = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('status') ?? '';
	return (STATUSES as readonly string[]).includes(value) ? (value as AppointmentStatus) : '';
}

/** The appointments list, still on the status the doctor was using. */
export function appointmentListHref(status: '' | AppointmentStatus): string {
	return status ? `/dashboard/appointments?status=${status}` : '/dashboard/appointments';
}
