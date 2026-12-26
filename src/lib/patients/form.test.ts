import { describe, expect, test } from 'vitest';
import type { PatientRecord } from '../api/backend';
import { bodyFromForm, changesFromForm, emptyPatientForm, formFromPatient, validatePatientForm } from './form';
import { patientListHref, patientPageParam, patientVisitFilter } from './list-filter';

const portalPatient = (): PatientRecord => ({
	id: '27b97bf2-00d5-4176-ab5c-c6ca653ad3f3',
	doctorId: 'doc-1',
	userId: 'user-1',
	fullName: 'talhaaa',
	age: null,
	gender: 'MALE',
	phone: '+8801733333333',
	email: 'salam@example.com',
	mainCondition: null,
	consultationType: 'OFFLINE',
	visitCount: 0,
	lastVisit: null,
	lastVisitText: '',
	notes: null,
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: '2026-12-01T00:00:00Z',
});

describe('patient form helpers', () => {
	test('allows editing a portal-registered patient whose age is null without requiring age', () => {
		const record = portalPatient();
		const form = formFromPatient(record);

		expect(form.age).toBe('');
		expect(validatePatientForm(form, { requireAge: false })).toEqual({});

		const edited = { ...form, condition: 'Hypertension', notes: 'Follow up in 2 weeks' };
		expect(changesFromForm(record, edited)).toEqual({
			mainCondition: 'Hypertension',
			notes: 'Follow up in 2 weeks',
		});
	});

	test('requires age on create, validates age range when provided, and omits age from body when empty', () => {
		const emptyAge = { ...emptyPatientForm(), fullName: 'Karim' };
		expect(validatePatientForm(emptyAge)).toEqual({ age: 'Age is required.' });
		expect(validatePatientForm(emptyAge, { requireAge: false })).toEqual({});
		expect(bodyFromForm(emptyAge).age).toBeUndefined();

		const badAge = { ...emptyAge, age: '150', email: 'bad-email' };
		expect(validatePatientForm(badAge)).toEqual({
			age: 'Age must be between 0 and 120.',
			email: 'Please enter a valid email address.',
		});
	});

	test('handles Svelte number and null values from <input type="number"> without crashing', () => {
		const numericForm = { ...emptyPatientForm(), fullName: 'Nadia', age: 29, visits: 3 };
		expect(validatePatientForm(numericForm)).toEqual({});
		expect(bodyFromForm(numericForm)).toMatchObject({ fullName: 'Nadia', age: 29, visitCount: 3 });

		const clearedForm = { ...emptyPatientForm(), fullName: 'Nadia', age: null, visits: null };
		expect(validatePatientForm(clearedForm, { requireAge: false })).toEqual({});
		expect(bodyFromForm(clearedForm)).toMatchObject({ fullName: 'Nadia', visitCount: 0 });
		expect(bodyFromForm(clearedForm).age).toBeUndefined();
	});
});

describe('patient list filter helpers', () => {
	test('reads offline/online filter and positive page numbers from URL search', () => {
		expect(patientVisitFilter('')).toBe('');
		expect(patientVisitFilter('?type=offline')).toBe('offline');
		expect(patientVisitFilter('?type=ONLINE')).toBe('online');
		expect(patientVisitFilter('?type=other')).toBe('');

		expect(patientPageParam('')).toBe(1);
		expect(patientPageParam('?page=3')).toBe(3);
		expect(patientPageParam('?page=0')).toBe(1);
		expect(patientPageParam('?page=abc')).toBe(1);
	});

	test('builds clean Patients list links', () => {
		expect(patientListHref('', 1)).toBe('/dashboard/patients');
		expect(patientListHref('online', 1)).toBe('/dashboard/patients?type=online');
		expect(patientListHref('offline', 2)).toBe('/dashboard/patients?type=offline&page=2');
		expect(patientListHref('', 2)).toBe('/dashboard/patients?page=2');
	});
});
