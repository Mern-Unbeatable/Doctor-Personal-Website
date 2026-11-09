import { describe, expect, test } from 'vitest';
import { CONTACT_SERVICE_OPTIONS } from '../contact/content';
import {
	APPOINTMENT_STATUSES,
	SAMPLE_APPOINTMENTS,
	SAMPLE_MESSAGES,
	SAMPLE_PATIENTS,
	addDays,
	averageRating,
	countBy,
	formatDay,
} from './sample';

describe('date helpers', () => {
	test('addDays moves a date by whole days across month ends', () => {
		const start = new Date(Date.UTC(2026, 10, 29, 12));
		expect(addDays(start, 2).toISOString().slice(0, 10)).toBe('2026-12-01');
		expect(addDays(start, -29).toISOString().slice(0, 10)).toBe('2026-10-31');
	});

	test('formatDay is a short weekday + date in the clinic time zone', () => {
		expect(formatDay(new Date(Date.UTC(2026, 10, 9, 20)))).toBe('Mon, Nov 9');
	});
});

describe('sample appointments', () => {
	test('every status is used, and each request names a real clinic service', () => {
		const used = new Set(SAMPLE_APPOINTMENTS.map((a) => a.status));
		for (const status of APPOINTMENT_STATUSES) expect(used.has(status.value), status.value).toBe(true);
		for (const appointment of SAMPLE_APPOINTMENTS) {
			expect(CONTACT_SERVICE_OPTIONS as readonly string[]).toContain(appointment.service);
			expect(appointment.time).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
		}
	});

	test('ids are unique', () => {
		expect(new Set(SAMPLE_APPOINTMENTS.map((a) => a.id)).size).toBe(SAMPLE_APPOINTMENTS.length);
	});
});

describe('sample patients and messages', () => {
	test('patients have initials, an age and a last-visit offset in the past', () => {
		expect(SAMPLE_PATIENTS.length).toBeGreaterThanOrEqual(6);
		for (const patient of SAMPLE_PATIENTS) {
			expect(patient.initials).toMatch(/^[A-Z]{2}$/);
			expect(patient.age).toBeGreaterThan(0);
			expect(patient.lastVisitDaysAgo).toBeGreaterThanOrEqual(0);
		}
	});

	test('messages cover contact form, callback and newsletter, with some unread', () => {
		const sources = new Set(SAMPLE_MESSAGES.map((m) => m.source));
		expect([...sources].sort()).toEqual(['callback', 'contact', 'newsletter']);
		expect(SAMPLE_MESSAGES.some((m) => m.unread)).toBe(true);
		expect(SAMPLE_MESSAGES.some((m) => !m.unread)).toBe(true);
	});
});

describe('countBy and averageRating', () => {
	test('countBy tallies by key', () => {
		expect(countBy(['a', 'b', 'a'], (x) => x)).toEqual({ a: 2, b: 1 });
	});

	test('averageRating parses string ratings and rounds to one decimal', () => {
		expect(averageRating(['4.9', '5.0', '4.7'])).toBe('4.9');
		expect(averageRating([])).toBe('-');
	});
});
