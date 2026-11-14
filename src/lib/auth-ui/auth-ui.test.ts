import { describe, expect, test } from 'vitest';
import { fillTemplate, formatNumber } from './format';
import { LOGIN_ROLES, ROLE_DASHBOARD, isLoginRole, signInPath } from './roles';
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE, sanitizePhoneInput, validatePhone } from './phone';
import { MOCK_OTP, OTP_LENGTH, checkOtp, RESEND_COOLDOWN_SECONDS, isOtpComplete, otpFromPaste, setOtpDigit, verifyMockOtp } from './otp';
import { MOCK_SESSION_KEY, clearMockSession, createMockSession, readMockSession, saveMockSession, type SessionStorageLike } from './session';

/** A small in-memory storage, like sessionStorage. */
function memoryStorage(): SessionStorageLike & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key),
	};
}

describe('login roles', () => {
	test('there are exactly three: doctor, patient and staff (compounder)', () => {
		expect([...LOGIN_ROLES]).toEqual(['doctor', 'patient', 'staff']);
	});

	test('isLoginRole accepts only those three', () => {
		expect(isLoginRole('doctor')).toBe(true);
		expect(isLoginRole('staff')).toBe(true);
		expect(isLoginRole('admin')).toBe(false);
		expect(isLoginRole(undefined)).toBe(false);
	});

	test('each role goes to its dashboard; the doctor and the compounder both open the dashboard', () => {
		expect(ROLE_DASHBOARD.doctor).toBe('/dashboard');
		expect(ROLE_DASHBOARD.patient).toBe('/patient');
		expect(ROLE_DASHBOARD.staff).toBe('/dashboard');
	});

	test('the sign-in address follows the language', () => {
		expect(signInPath('patient', 'en')).toBe('/sign-in/patient');
		expect(signInPath('patient', 'bn')).toBe('/bn/sign-in/patient');
	});
});

describe('phone number', () => {
	test('Bangladesh (+880) is the default and the first country', () => {
		expect(DEFAULT_COUNTRY_CODE).toBe('+880');
		expect(COUNTRY_CODES[0]!.dial).toBe('+880');
		expect(COUNTRY_CODES.length).toBeGreaterThan(3);
		expect(new Set(COUNTRY_CODES.map((c) => c.iso)).size).toBe(COUNTRY_CODES.length);
	});

	test('sanitizePhoneInput keeps only digits', () => {
		expect(sanitizePhoneInput('017-1234 5678')).toBe('01712345678');
		expect(sanitizePhoneInput('abc')).toBe('');
	});

	test('a Bangladesh mobile number works with or without the leading 0', () => {
		expect(validatePhone('+880', '01712345678')).toEqual({ ok: true, e164: '+8801712345678' });
		expect(validatePhone('+880', '1712345678')).toEqual({ ok: true, e164: '+8801712345678' });
		expect(validatePhone('+880', '017 1234-5678')).toEqual({ ok: true, e164: '+8801712345678' });
	});

	test('an empty number and a wrong number are different errors', () => {
		expect(validatePhone('+880', '')).toEqual({ ok: false, reason: 'empty' });
		expect(validatePhone('+880', '   ')).toEqual({ ok: false, reason: 'empty' });
		expect(validatePhone('+880', '12345')).toEqual({ ok: false, reason: 'invalid' });
		expect(validatePhone('+880', '0212345678')).toEqual({ ok: false, reason: 'invalid' });
		expect(validatePhone('+880', '017123456789')).toEqual({ ok: false, reason: 'invalid' });
	});

	test('other countries accept a plausible length (6 to 12 digits)', () => {
		expect(validatePhone('+91', '9876543210')).toEqual({ ok: true, e164: '+919876543210' });
		expect(validatePhone('+91', '123')).toEqual({ ok: false, reason: 'invalid' });
		expect(validatePhone('+91', '1234567890123')).toEqual({ ok: false, reason: 'invalid' });
	});
});

describe('one-time code (mock)', () => {
	test('six digits, a 30 second wait before Resend, and one fixed demo code', () => {
		expect(OTP_LENGTH).toBe(6);
		expect(RESEND_COOLDOWN_SECONDS).toBe(30);
		expect(MOCK_OTP).toHaveLength(OTP_LENGTH);
	});

	test('setOtpDigit keeps one digit per box and ignores letters', () => {
		const empty = Array<string>(OTP_LENGTH).fill('');
		expect(setOtpDigit(empty, 2, '7')[2]).toBe('7');
		expect(setOtpDigit(empty, 2, 'a')[2]).toBe('');
		expect(setOtpDigit(empty, 2, '45')[2]).toBe('5');
		expect(empty[2]).toBe('');
	});

	test('pasting a code fills the boxes', () => {
		expect(otpFromPaste('123 456')).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(otpFromPaste('12')).toEqual(['1', '2', '', '', '', '']);
		expect(otpFromPaste('12345678')).toHaveLength(OTP_LENGTH);
	});

	test('isOtpComplete needs every box filled', () => {
		expect(isOtpComplete(['1', '2', '3', '4', '5', ''])).toBe(false);
		expect(isOtpComplete(['1', '2', '3', '4', '5', '6'])).toBe(true);
	});

	test('checkOtp says what is wrong with a code, or nothing', () => {
		expect(checkOtp(['1', '2', '3', '', '', ''])).toBe('incomplete');
		expect(checkOtp([...'000000'])).toBe('wrong');
		expect(checkOtp([...MOCK_OTP])).toBeNull();
	});

	test('only the demo code is accepted', () => {
		expect(verifyMockOtp(MOCK_OTP)).toBe(true);
		expect(verifyMockOtp('000000')).toBe(false);
		expect(verifyMockOtp('')).toBe(false);
	});
});

describe('text helpers', () => {
	test('fillTemplate replaces {markers} and leaves unknown ones alone', () => {
		expect(fillTemplate('Sign in as {role}', { role: 'Patient' })).toBe('Sign in as Patient');
		expect(fillTemplate('{a} and {b}', { a: 1 })).toBe('1 and {b}');
	});

	test('numbers use Bangla digits on a Bangla page', () => {
		expect(formatNumber(30, 'en')).toBe('30');
		expect(formatNumber(30, 'bn')).toBe('৩০');
	});
});

describe('mock sign-in session', () => {
	test('saves and reads a session for the same role', () => {
		const storage = memoryStorage();
		saveMockSession(storage, createMockSession('patient', '+8801712345678', 1_000));
		expect(readMockSession(storage, 'patient')).toEqual({ role: 'patient', phone: '+8801712345678', signedInAt: 1_000 });
	});

	test('a session for another role is not a session for this one', () => {
		const storage = memoryStorage();
		saveMockSession(storage, createMockSession('patient', '+8801712345678', 1));
		expect(readMockSession(storage, 'staff')).toBeNull();
	});

	test('broken or missing data is treated as signed out', () => {
		const storage = memoryStorage();
		expect(readMockSession(storage, 'patient')).toBeNull();
		storage.setItem(MOCK_SESSION_KEY, '{not json');
		expect(readMockSession(storage, 'patient')).toBeNull();
		storage.setItem(MOCK_SESSION_KEY, JSON.stringify({ role: 'admin', phone: '1', signedInAt: 1 }));
		expect(readMockSession(storage, 'patient')).toBeNull();
	});

	test('clearMockSession signs out', () => {
		const storage = memoryStorage();
		saveMockSession(storage, createMockSession('staff', '+8801712345678', 1));
		clearMockSession(storage);
		expect(readMockSession(storage, 'staff')).toBeNull();
	});
});
