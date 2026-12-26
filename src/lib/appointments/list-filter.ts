import type { AppointmentRecord } from '../api/backend';
import type { AppointmentStatus } from './convert';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

/** Rows per page on the appointments list. */
export const APPOINTMENT_PAGE_SIZE = 10;

/** The status chosen on the appointments list. An unknown or empty value means every status. */
export function appointmentStatusFilter(search: string): '' | AppointmentStatus {
	const value = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('status') ?? '';
	return (STATUSES as readonly string[]).includes(value) ? (value as AppointmentStatus) : '';
}

/** The page number in the address, defaulting to 1. */
export function appointmentPageParam(search: string): number {
	const raw = Number(new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('page') ?? '');
	return Number.isInteger(raw) && raw >= 1 ? raw : 1;
}

/** The appointments list, still on the status and page the doctor was using. */
export function appointmentListHref(status: '' | AppointmentStatus, page = 1): string {
	const params = new URLSearchParams();
	if (status) params.set('status', status);
	if (page > 1) params.set('page', String(page));
	const query = params.toString();
	return query ? `/dashboard/appointments?${query}` : '/dashboard/appointments';
}

/** Where the visit happens: the chamber name when offline, or "Online video" when no chamber is set. */
export function appointmentPlace(item: Pick<AppointmentRecord, 'chamberId' | 'chamberName'>): string {
	const named = item.chamberName?.en?.trim() || item.chamberName?.bn?.trim() || '';
	if (named) return named;
	return item.chamberId ? 'Chamber' : 'Online video';
}

export interface QuickStatusAction {
	next: AppointmentStatus;
	label: string;
	doneText: string;
}

/** One-click next steps from the appointments list. Final statuses stay editable through the Edit page. */
export function quickStatusActions(status: AppointmentStatus): readonly QuickStatusAction[] {
	if (status === 'pending') {
		return [
			{ next: 'confirmed', label: 'Confirm', doneText: 'Appointment confirmed' },
			{ next: 'cancelled', label: 'Cancel', doneText: 'Appointment cancelled' },
		];
	}
	if (status === 'confirmed') {
		return [
			{ next: 'completed', label: 'Complete', doneText: 'Appointment completed' },
			{ next: 'cancelled', label: 'Cancel', doneText: 'Appointment cancelled' },
		];
	}
	return [];
}
