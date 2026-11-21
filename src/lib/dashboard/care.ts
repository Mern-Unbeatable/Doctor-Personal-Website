import type { VisitType } from '../store/collections';

/** One patient as the Patient Care page lists them. */
export interface CarePatient {
	id: string;
	name: string;
	age: number;
	gender: string;
	phone: string;
	condition: string;
	/** YYYY-MM-DD or empty. */
	lastVisit: string;
	visitType: VisitType;
}

export type CareFilter = 'all' | VisitType;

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
