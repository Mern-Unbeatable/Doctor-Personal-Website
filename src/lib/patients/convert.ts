import type { CarePatient } from '../dashboard/care';

export type PatientGender = 'Female' | 'Male' | 'Other';
export type PatientVisit = 'offline' | 'online';

/** The form's gender, sent in the capitals the backend stores. */
export function apiGender(gender: string): string {
	const value = gender.trim().toLowerCase();
	if (value === 'male') return 'MALE';
	if (value === 'other') return 'OTHER';
	return 'FEMALE';
}

/** The backend's gender, shown with the words the dashboard already uses. */
export function formGender(gender: string): PatientGender {
	const value = gender.trim().toUpperCase();
	if (value === 'MALE') return 'Male';
	if (value === 'OTHER') return 'Other';
	return 'Female';
}

/** The form's consultation, sent in the capitals the backend stores. */
export function apiVisit(visit: string): string {
	return visit.trim().toLowerCase() === 'online' ? 'ONLINE' : 'OFFLINE';
}

/** The backend's consultation, shown with the words the dashboard already uses. */
export function formVisit(visit: string): PatientVisit {
	return visit.trim().toUpperCase() === 'ONLINE' ? 'online' : 'offline';
}

/** "2026-11-30" becomes "11/30/2026", the date the create request sends. */
export function apiLastVisit(iso: string): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
	if (!match) return iso.trim();
	return `${Number(match[2])}/${Number(match[3])}/${match[1]}`;
}

/** "34 / Female", or only the gender when the age was left empty. */
export function ageAndGender(age: number | null, gender: string): string {
	const label = formGender(gender);
	return typeof age === 'number' ? `${age} / ${label}` : label;
}

/** "Mon, Nov 30", or "-" when the patient has no last visit. */
export function visitDay(iso: string | null): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
	if (!match) return '-';
	return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
		new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))),
	);
}

/** One patient from the care list, using only the fields the cards already show. */
export function toCarePatient(record: {
	id: string;
	fullName: string;
	age: number | null;
	gender: string;
	phone?: string | null;
	mainCondition?: string | null;
	lastVisit?: string | null;
	consultationType?: string | null;
}): CarePatient {
	return {
		id: record.id,
		name: record.fullName,
		age: typeof record.age === 'number' ? record.age : null,
		gender: formGender(record.gender ?? ''),
		phone: record.phone ?? '',
		condition: record.mainCondition ?? '',
		lastVisit: record.lastVisit ?? '',
		visitType: formVisit(record.consultationType ?? ''),
	};
}
