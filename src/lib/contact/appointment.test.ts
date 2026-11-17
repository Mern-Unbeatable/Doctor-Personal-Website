import { describe, expect, test } from 'vitest';
import { buildAppointmentMailto, validateAppointment } from './appointment';

const valid = {
	name: 'Jane Doe',
	email: 'jane@example.com',
	phone: '01712345678',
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

	test('the short contact form needs a phone number; the booking form may leave it out', () => {
		expect(validateAppointment({ ...valid, phone: ' ' }, undefined, true).phone).toMatch(/phone/i);
		expect(validateAppointment({ ...valid, phone: '' })).toEqual({});
	});

	test('a phone number must look like one: 6 to 15 digits, with an optional + and spaces or dashes', () => {
		for (const good of ['01712345678', '+880 1712-345678', '+1 (415) 555 0100', '123456']) expect(validateAppointment({ ...valid, phone: good }).phone, good).toBeUndefined();
		for (const bad of ['abc', '12345', '1234567890123456', '017-ABC-1234', '++8801712345678']) expect(validateAppointment({ ...valid, phone: bad }).phone, bad).toMatch(/phone/i);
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
		expect(params.get('body')).toContain('Phone: 01712345678');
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
