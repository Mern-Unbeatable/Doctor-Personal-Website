import type { PatientBody, PatientChanges, PatientRecord } from '../api/backend';
import { apiGender, apiLastVisit, apiVisit, formGender, formVisit, type PatientGender, type PatientVisit } from './convert';

/** The patient form. The same boxes the dashboard already had. */
export interface PatientForm {
	fullName: string;
	age: string;
	gender: PatientGender;
	phone: string;
	email: string;
	condition: string;
	visitType: PatientVisit;
	visits: string;
	lastVisit: string;
	notes: string;
}

export type PatientFormErrors = Partial<Record<'fullName' | 'age' | 'email' | 'visits' | 'lastVisit', string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export function validatePatientForm(form: PatientForm): PatientFormErrors {
	const errors: PatientFormErrors = {};
	if (!form.fullName.trim()) errors.fullName = 'Full name is required.';
	if (!form.age.trim()) errors.age = 'Age is required.';
	else {
		const age = Number(form.age);
		if (!Number.isFinite(age)) errors.age = 'Age must be a number.';
		else if (age < 0 || age > 120) errors.age = 'Age must be between 0 and 120.';
	}
	if (form.visits.trim()) {
		const visits = Number(form.visits);
		if (!Number.isFinite(visits) || !Number.isInteger(visits)) errors.visits = 'Number of visits must be a whole number.';
		else if (visits < 0 || visits > 999) errors.visits = 'Number of visits must be between 0 and 999.';
	}
	if (form.email.trim() && !EMAIL.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
	if (form.lastVisit.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.lastVisit)) errors.lastVisit = 'Please choose a valid date.';
	return errors;
}

export function bodyFromForm(form: PatientForm): PatientBody {
	const body: PatientBody = {
		fullName: form.fullName.trim(),
		age: Number(form.age),
		gender: apiGender(form.gender),
		phone: form.phone.trim(),
		email: form.email.trim(),
		mainCondition: form.condition.trim(),
		consultationType: apiVisit(form.visitType),
		visitCount: form.visits.trim() ? Number(form.visits) : 0,
		notes: form.notes.trim(),
	};
	if (form.lastVisit.trim()) body.lastVisit = apiLastVisit(form.lastVisit);
	return body;
}

/** Only the text that differs. The date is compared as YYYY-MM-DD and sent as "11/30/2026". */
export function changesFromForm(record: PatientRecord, form: PatientForm): PatientChanges {
	const next = bodyFromForm(form);
	const changes: PatientChanges = {};
	if (next.fullName !== (record.fullName ?? '')) changes.fullName = next.fullName;
	if (next.age !== (typeof record.age === 'number' ? record.age : undefined)) changes.age = next.age;
	if (next.gender !== (record.gender ?? '').toUpperCase()) changes.gender = next.gender;
	if (next.phone !== (record.phone ?? '')) changes.phone = next.phone;
	if ((next.email ?? '') !== (record.email ?? '')) changes.email = next.email;
	if ((next.mainCondition ?? '') !== (record.mainCondition ?? '')) changes.mainCondition = next.mainCondition;
	if (next.consultationType !== (record.consultationType ?? '').toUpperCase()) changes.consultationType = next.consultationType;
	if (next.visitCount !== (record.visitCount ?? 0)) changes.visitCount = next.visitCount;
	if ((form.lastVisit || '') !== (record.lastVisit ?? '')) changes.lastVisit = next.lastVisit ?? '';
	if ((next.notes ?? '') !== (record.notes ?? '')) changes.notes = next.notes;
	return changes;
}

export function patientProblemText(status: number): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change patients.';
	if (status === 404) return 'That patient no longer exists.';
	if (status === 0) return 'The patients service could not be reached.';
	return 'Something went wrong. Please try again.';
}
