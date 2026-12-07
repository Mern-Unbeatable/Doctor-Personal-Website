import { describe, expect, test } from 'vitest';
import { SERVICES_PAGE_CARDS } from '../services-page/sample';
import { SAMPLE_APPOINTMENTS, SAMPLE_PATIENTS } from './sample';

describe('demo appointments', () => {
	test('cover every status, and each names a real clinic service', () => {
		const statuses = new Set(SAMPLE_APPOINTMENTS.map((a) => a.status));
		expect([...statuses].sort()).toEqual(['cancelled', 'completed', 'confirmed', 'pending']);
		for (const appointment of SAMPLE_APPOINTMENTS) {
			expect(SERVICES_PAGE_CARDS.map((card) => card.title), appointment.service).toContain(appointment.service);
			expect(appointment.time).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
		}
	});

	test('ids are unique', () => {
		expect(new Set(SAMPLE_APPOINTMENTS.map((a) => a.id)).size).toBe(SAMPLE_APPOINTMENTS.length);
	});
});

describe('demo patients', () => {
	test('have initials, an age and a last visit in the past', () => {
		expect(SAMPLE_PATIENTS.length).toBeGreaterThanOrEqual(6);
		for (const patient of SAMPLE_PATIENTS) {
			expect(patient.initials).toMatch(/^[A-Z]{2}$/);
			expect(patient.age).toBeGreaterThan(0);
			expect(patient.lastVisitDaysAgo).toBeGreaterThanOrEqual(0);
		}
	});
});
