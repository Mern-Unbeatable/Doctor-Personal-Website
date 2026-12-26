import type { PatientBody, PatientChanges, PatientRecord } from '../api/backend';
import { apiGender, apiLastVisit, apiVisit, formGender, formVisit, type PatientGender, type PatientVisit } from './convert';

/** The patient form. Numeric inputs in Svelte bind as number | null at runtime, so we coerce safely. */
export interface PatientForm {
	fullName: string;
	age: string | number | null;
	gender: PatientGender;
	phone: string;
	email: string;
	condition: string;
	visitType: PatientVisit;
	visits: string | number | null;
	lastVisit: string;
	notes: string;
}

export type PatientFormErrors = Partial<Record<'fullName' | 'age' | 'email' | 'visits' | 'lastVisit', string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const textOf = (value: unknown): string => (value === null || value === undefined ? '' : String(value).trim());

export const emptyPatientForm = (): PatientForm => ({
	fullName: '',
	age: '',
	gender: 'Female',
	phone: '',
	email: '',
	condition: '',
	visitType: 'offline',
	visits: '',
	lastVisit: '',
	notes: '',
});

export function formFromPatient(record: PatientRecord): PatientForm {
	return {
		fullName: record.fullName ?? '',
		age: typeof record.age === 'number' ? String(record.age) : '',
		gender: formGender(record.gender),
		phone: record.phone ?? '',
		email: record.email ?? '',
		condition: record.mainCondition ?? '',
		visitType: formVisit(record.consultationType),
		visits: typeof record.visitCount === 'number' ? String(record.visitCount) : '',
		lastVisit: record.lastVisit ?? '',
		notes: record.notes ?? '',
	};
}

export function validatePatientForm(form: PatientForm, options: { requireAge?: boolean } = {}): PatientFormErrors {
	const { requireAge = true } = options;
	const errors: PatientFormErrors = {};
	if (!textOf(form.fullName)) errors.fullName = 'Full name is required.';
	const ageText = textOf(form.age);
	if (!ageText) {
		if (requireAge) errors.age = 'Age is required.';
	} else {
		const age = Number(ageText);
		if (!Number.isFinite(age)) errors.age = 'Age must be a number.';
		else if (age < 0 || age > 120) errors.age = 'Age must be between 0 and 120.';
	}
	const visitsText = textOf(form.visits);
	if (visitsText) {
		const visits = Number(visitsText);
		if (!Number.isFinite(visits) || !Number.isInteger(visits)) errors.visits = 'Number of visits must be a whole number.';
		else if (visits < 0 || visits > 999) errors.visits = 'Number of visits must be between 0 and 999.';
	}
	const emailText = textOf(form.email);
	if (emailText && !EMAIL.test(emailText)) errors.email = 'Please enter a valid email address.';
	const lastVisitText = textOf(form.lastVisit);
	if (lastVisitText && !/^\d{4}-\d{2}-\d{2}$/.test(lastVisitText)) errors.lastVisit = 'Please choose a valid date.';
	return errors;
}

export function bodyFromForm(form: PatientForm): PatientBody {
	const ageText = textOf(form.age);
	const visitsText = textOf(form.visits);
	const lastVisitText = textOf(form.lastVisit);
	const body: PatientBody = {
		fullName: textOf(form.fullName),
		gender: apiGender(form.gender),
		phone: textOf(form.phone),
		email: textOf(form.email),
		mainCondition: textOf(form.condition),
		consultationType: apiVisit(form.visitType),
		visitCount: visitsText ? Number(visitsText) : 0,
		notes: textOf(form.notes),
	};
	if (ageText) body.age = Number(ageText);
	if (lastVisitText) body.lastVisit = apiLastVisit(lastVisitText);
	return body;
}

/** Only the text that differs. The date is compared as YYYY-MM-DD and sent as "11/30/2026". */
export function changesFromForm(record: PatientRecord, form: PatientForm): PatientChanges {
	const next = bodyFromForm(form);
	const changes: PatientChanges = {};
	if (next.fullName !== (record.fullName ?? '')) changes.fullName = next.fullName;
	const hadAge = typeof record.age === 'number' ? record.age : undefined;
	if (next.age !== undefined && next.age !== hadAge) changes.age = next.age;
	if (next.gender !== (record.gender ?? '').toUpperCase()) changes.gender = next.gender;
	if (next.phone !== (record.phone ?? '')) changes.phone = next.phone;
	if ((next.email ?? '') !== (record.email ?? '')) changes.email = next.email;
	if ((next.mainCondition ?? '') !== (record.mainCondition ?? '')) changes.mainCondition = next.mainCondition;
	if (next.consultationType !== (record.consultationType ?? '').toUpperCase()) changes.consultationType = next.consultationType;
	if (next.visitCount !== (record.visitCount ?? 0)) changes.visitCount = next.visitCount;
	if (textOf(form.lastVisit) !== (record.lastVisit ?? '')) changes.lastVisit = next.lastVisit ?? '';
	if ((next.notes ?? '') !== (record.notes ?? '')) changes.notes = next.notes;
	return changes;
}

export function patientProblemText(status: number, detail = ''): string {
	if (status === 400) return detail.trim() || 'Please check the patient details and try again.';
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change patients.';
	if (status === 404) return 'That patient no longer exists.';
	if (status === 0) return 'The patients service could not be reached.';
	return 'Something went wrong. Please try again.';
}
