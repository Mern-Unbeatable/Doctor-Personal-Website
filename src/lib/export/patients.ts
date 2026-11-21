import { visitTypeOf, type Patient } from '../store/collections';
import { buildPdf, type PdfBlock } from './pdf';

/** The patient PDFs of the dashboard: the whole list on one file, or the record of one patient. */

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "Nov 13, 2026", or "-" when there is no date. */
export function exportDate(iso: string): string {
	const match = DAY.exec(iso);
	if (!match) return iso || '-';
	return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

const today = (now: Date): string => now.toISOString().slice(0, 10);

const footer = (now: Date): string => `Private: patient records. Made on ${exportDate(today(now))}.`;

/** The first letters and digits of a name, joined with dashes: "Stacy Mitchell" gives "stacy-mitchell". */
export const fileSlug = (name: string): string =>
	name
		.normalize('NFKD')
		.replace(/[^\x20-\x7e]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 40) || 'patient';

export const listFileName = (now: Date): string => `patients-${today(now)}.pdf`;
export const recordFileName = (patient: Patient, now: Date): string => `patient-${fileSlug(patient.name)}-${today(now)}.pdf`;

const ageAndGender = (patient: Patient): string => [patient.age ? `${patient.age} years` : '', patient.gender].filter(Boolean).join(', ');

export function patientListPdf(patients: readonly Patient[], brand: string, now: Date): Uint8Array<ArrayBuffer> {
	const blocks: PdfBlock[] = [
		{ kind: 'title', text: 'Patients', subtitle: `${patients.length} ${patients.length === 1 ? 'patient' : 'patients'}. Made on ${exportDate(today(now))}.` },
		{
			kind: 'table',
			columns: [
				{ label: 'Patient', share: 0.24 },
				{ label: 'Age / Gender', share: 0.14 },
				{ label: 'Condition', share: 0.22 },
				{ label: 'Phone', share: 0.18 },
				{ label: 'Visits', share: 0.08 },
				{ label: 'Last visit', share: 0.14 },
			],
			rows: patients.map((p) => [p.name, [p.age || '', p.gender].filter(Boolean).join(' / '), p.condition, p.phone, String(p.visits), exportDate(p.lastVisit)]),
		},
	];
	return buildPdf(blocks, { header: brand, footer: footer(now) });
}

export function patientRecordPdf(patient: Patient, brand: string, now: Date): Uint8Array<ArrayBuffer> {
	const blocks: PdfBlock[] = [
		{ kind: 'title', text: patient.name, subtitle: ageAndGender(patient) },
		{ kind: 'heading', text: 'Contact' },
		{
			kind: 'fields',
			rows: [
				['Phone', patient.phone],
				['Email', patient.email],
			],
		},
		{ kind: 'heading', text: 'Care' },
		{
			kind: 'fields',
			rows: [
				['Main condition', patient.condition],
				['Consultation', visitTypeOf(patient) === 'online' ? 'Online (video)' : 'Offline (chamber)'],
				['Number of visits', String(patient.visits)],
				['Last visit', exportDate(patient.lastVisit)],
			],
		},
		{ kind: 'heading', text: 'Notes' },
		{ kind: 'paragraph', text: patient.notes || 'No notes.' },
	];
	return buildPdf(blocks, { header: brand, footer: footer(now) });
}
