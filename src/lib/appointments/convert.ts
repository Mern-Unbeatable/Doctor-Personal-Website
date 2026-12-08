export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

/** "16:00" becomes "4:00 PM", the clock the booking request sends. A clock that is already written out is left as it is. */
export function clockToApiTime(time: string): string {
	const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
	if (!match) return time.trim();
	const hour = Number(match[1]);
	return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
}

/** The form's status, sent in the capitals the backend stores. */
export function apiStatus(status: string): string {
	return status.trim().toUpperCase();
}

/** The backend's status, shown with the words the dashboard already uses. */
export function formStatus(status: string): AppointmentStatus {
	const value = status.trim().toLowerCase();
	return (STATUSES as readonly string[]).includes(value) ? (value as AppointmentStatus) : 'pending';
}

export function statusLabel(status: AppointmentStatus): string {
	return status.charAt(0).toUpperCase() + status.slice(1);
}
