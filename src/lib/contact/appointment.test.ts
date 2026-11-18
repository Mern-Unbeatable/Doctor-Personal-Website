import { describe, expect, test } from 'vitest';
import { buildAppointmentMailto, composePhone, validateAppointment } from './appointment';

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

describe('composePhone: the country code and the number typed beside it', () => {
	test('a Bangladesh number is written with the code, without the leading 0', () => {
		expect(composePhone('+880', '01712345678')).toEqual({ phone: '+880 1712345678', problem: false });
		expect(composePhone('+880', '1712-345 678')).toEqual({ phone: '+880 1712345678', problem: false });
	});

	test('other countries keep their own code', () => {
		expect(composePhone('+91', '98765 43210')).toEqual({ phone: '+91 9876543210', problem: false });
		expect(composePhone('+1', '(415) 555-0100')).toEqual({ phone: '+1 4155550100', problem: false });
	});

	test('nothing typed is no phone number, not a problem', () => {
		expect(composePhone('+880', '')).toEqual({ phone: '', problem: false });
		expect(composePhone('+880', '   ')).toEqual({ phone: '', problem: false });
	});

	test('letters or a number that is too short for the country are a problem', () => {
		expect(composePhone('+880', 'call me').problem).toBe(true);
		expect(composePhone('+880', '12345').problem).toBe(true);
		expect(composePhone('+91', '123').problem).toBe(true);
	});

	test('the composed number passes the form check', () => {
		const base = { name: 'Jane', email: 'jane@example.com', date: '', service: 'x', message: '' };
		expect(validateAppointment({ ...base, phone: composePhone('+880', '01712345678').phone }, undefined, true).phone).toBeUndefined();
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
