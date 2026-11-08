import { describe, expect, test } from 'vitest';
import { buildAppointmentMailto, validateAppointment } from './appointment';

const valid = {
	name: 'Jane Doe',
	email: 'jane@example.com',
	date: '2026-12-01',
	service: 'General Medicine Consultation',
	message: 'Persistent cough & fever',
};

describe('validateAppointment', () => {
	test('accepts a complete request', () => {
		expect(validateAppointment(valid)).toEqual({});
	});

	test('requires name, email and service', () => {
		const errors = validateAppointment({ ...valid, name: ' ', email: '', service: '' });
		expect(Object.keys(errors).sort()).toEqual(['email', 'name', 'service']);
	});

	test('rejects malformed emails', () => {
		expect(validateAppointment({ ...valid, email: 'not-an-email' }).email).toMatch(/valid/);
	});

	test('date and message are optional', () => {
		expect(validateAppointment({ ...valid, date: '', message: '' })).toEqual({});
	});
});

describe('buildAppointmentMailto', () => {
	test('targets the clinic address with an encoded subject and body', () => {
		const url = buildAppointmentMailto('hello@drkamrul.com', valid);
		expect(url.startsWith('mailto:hello@drkamrul.com?')).toBe(true);
		const params = new URL(url).searchParams;
		expect(params.get('subject')).toBe('Appointment request: General Medicine Consultation');
		expect(params.get('body')).toContain('Name: Jane Doe');
		expect(params.get('body')).toContain('Persistent cough & fever');
	});

	test('never leaves "+" for spaces', () => {
		expect(buildAppointmentMailto('a@b.co', valid)).not.toContain('+');
	});

	test('falls back to placeholders for optional fields', () => {
		const body = new URL(
			buildAppointmentMailto('a@b.co', { ...valid, date: '', message: '' }),
		).searchParams.get('body');
		expect(body).toContain('Not specified');
		expect(body).toContain('(no message)');
	});
});
