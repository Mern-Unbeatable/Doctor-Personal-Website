import type { PatientVisit } from './convert';

const TYPES = ['offline', 'online'] as const;

/** Rows per page on the patients list. */
export const PATIENT_PAGE_SIZE = 10;

export type PatientVisitFilter = '' | PatientVisit;

/** Consultation type chosen on the patients list (?type=offline|online). Anything else means everyone. */
export function patientVisitFilter(search: string): PatientVisitFilter {
	const value = (new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('type') ?? '').toLowerCase();
	return (TYPES as readonly string[]).includes(value) ? (value as PatientVisit) : '';
}

/** The page number in the address, defaulting to 1. */
export function patientPageParam(search: string): number {
	const raw = Number(new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('page') ?? '');
	return Number.isInteger(raw) && raw >= 1 ? raw : 1;
}

/** Clean Patients list URL preserving filter and page. */
export function patientListHref(type: PatientVisitFilter, page = 1): string {
	const params = new URLSearchParams();
	if (type) params.set('type', type);
	if (page > 1) params.set('page', String(page));
	const query = params.toString();
	return query ? `/dashboard/patients?${query}` : '/dashboard/patients';
}
