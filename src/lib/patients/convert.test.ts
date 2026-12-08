import { describe, expect, test } from 'vitest';
import { ageAndGender, apiGender, apiLastVisit, formGender, formVisit, toCarePatient, visitDay } from './convert';
import { bodyFromForm, emptyPatientForm } from './form';

describe('patient fields', () => {
	test('gender and consultation use the words the form already shows', () => {
		expect(formGender('FEMALE')).toBe('Female');
		expect(formGender('MALE')).toBe('Male');
		expect(apiGender('Female')).toBe('FEMALE');
		expect(formVisit('OFFLINE')).toBe('offline');
		expect(formVisit('ONLINE')).toBe('online');
	});

	test('the date is written the way the create request sends it, and the list shows the weekday', () => {
		expect(apiLastVisit('2026-11-30')).toBe('11/30/2026');
		expect(visitDay('2026-11-30')).toBe('Mon, Nov 30');
		expect(visitDay(null)).toBe('-');
	});

	test('a care card keeps the name, age, gender, condition, phone, last visit and offline or online', () => {
		expect(
			toCarePatient({
				id: '27b97bf2-00d5-4176-ab5c-c6ca653ad3f3',
				fullName: 'talhaaa',
				age: null,
				gender: 'MALE',
				phone: '+8801733333333',
				mainCondition: null,
				consultationType: 'OFFLINE',
				lastVisit: null,
			}),
		).toEqual({ id: '27b97bf2-00d5-4176-ab5c-c6ca653ad3f3', name: 'talhaaa', age: null, gender: 'Male', phone: '+8801733333333', condition: '', lastVisit: '', visitType: 'offline' });
	});

	test('a missing age shows only the gender', () => {
		expect(ageAndGender(34, 'FEMALE')).toBe('34 / Female');
		expect(ageAndGender(null, 'MALE')).toBe('Male');
	});

	test('the create body uses the backend names', () => {
		const form = { ...emptyPatientForm(), fullName: 'Stacy Mitchell', age: '34', phone: '+8801644444444', email: 'Stacy@gmail.com', condition: 'Type 2 diabetes', visits: '1', lastVisit: '2026-11-30', notes: 'hello' };
		expect(bodyFromForm(form)).toMatchObject({
			fullName: 'Stacy Mitchell',
			age: 34,
			gender: 'FEMALE',
			consultationType: 'OFFLINE',
			visitCount: 1,
			lastVisit: '11/30/2026',
			mainCondition: 'Type 2 diabetes',
			notes: 'hello',
		});
	});
});
