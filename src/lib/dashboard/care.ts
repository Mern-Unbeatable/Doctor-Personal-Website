import type { VisitType } from '../store/collections';

/** One patient as the Patient Care page lists them. */
export interface CarePatient {
	id: string;
	name: string;
	age: number | null;
	gender: string;
	phone: string;
	condition: string;
	/** YYYY-MM-DD or empty. */
	lastVisit: string;
	visitType: VisitType;
}

export type CareFilter = 'all' | VisitType;

/** The All / Offline / Online cards and the search box, as the patient list query. */
export function careListQuery(filter: CareFilter, search: string): { consultationType?: 'OFFLINE' | 'ONLINE'; search?: string } {
	const text = search.trim();
	return {
		...(filter === 'online' ? { consultationType: 'ONLINE' as const } : filter === 'offline' ? { consultationType: 'OFFLINE' as const } : {}),
		...(text ? { search: text } : {}),
	};
}

/** The patients of one group, and of all when the group is "all". */
export const inGroup = (patients: readonly CarePatient[], filter: CareFilter): CarePatient[] => (filter === 'all' ? [...patients] : patients.filter((patient) => patient.visitType === filter));

/** Patients whose name, phone or condition has the words typed in the search box. */
export function searchPatients(patients: readonly CarePatient[], query: string): CarePatient[] {
	const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
	return patients.filter((patient) => {
		const hay = `${patient.name} ${patient.phone} ${patient.condition}`.toLowerCase();
		return words.every((word) => hay.includes(word));
	});
}

export const initialsOf = (name: string): string =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word.charAt(0).toUpperCase())
		.join('');

/** The last ten digits of a phone number: "+880 1680 092067", "+8801680092067" and "01680092067" are the same phone. */
const PHONE_DIGITS = 10;
const phoneKey = (phone: string): string => phone.replace(/\D/g, '').slice(-PHONE_DIGITS);

/** Whether two phone numbers are the same phone, however they are written. An empty or too short number matches nothing. */
export function samePhone(a: string, b: string): boolean {
	const key = phoneKey(a);
	return key.length === PHONE_DIGITS && key === phoneKey(b);
}

/** The documents one patient uploaded or was sent, found by their phone number. */
export const documentsOf = <T extends { patient: string }>(documents: readonly T[], phone: string): T[] =>
	documents.filter((doc) => samePhone(doc.patient, phone));
