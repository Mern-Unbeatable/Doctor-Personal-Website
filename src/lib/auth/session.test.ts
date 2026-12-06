import { describe, expect, test } from 'vitest';
import { createRateLimiter, signSession, verifySession } from './session';

const SECRET = 'test-secret-test-secret-test-secret-1234';

describe('session token', () => {
	test('round-trips the doctor email', () => {
		const token = signSession('doctor@gmail.com', SECRET, 1000, 60);
		expect(verifySession(token, SECRET, 1500)).toEqual({ email: 'doctor@gmail.com', role: 'admin' });
	});

	test('a compounder session keeps the role and the phone number', () => {
		const token = signSession('compounder@gmail.com', SECRET, 1000, 60, { role: 'compounder', phone: '+8801771771916' });
		expect(verifySession(token, SECRET, 1500)).toEqual({ email: 'compounder@gmail.com', role: 'compounder', phone: '+8801771771916' });
	});

	test('rejects expired, tampered, wrong-secret and junk tokens', () => {
		const token = signSession('doctor@gmail.com', SECRET, 1000, 60);
		expect(verifySession(token, SECRET, 1000 + 61_000)).toBeNull();
		expect(verifySession(`${token}x`, SECRET, 1500)).toBeNull();
		expect(verifySession(token, 'another-secret-another-secret-12345', 1500)).toBeNull();
		const [payload] = token.split('.');
		const forged = Buffer.from(JSON.stringify({ email: 'evil@x.com', exp: 9e15 })).toString('base64url');
		expect(verifySession(`${forged}.${token.split('.')[1]}`, SECRET, 1500)).toBeNull();
		expect(verifySession(payload ?? '', SECRET, 1500)).toBeNull();
		expect(verifySession('', SECRET, 1500)).toBeNull();
		expect(verifySession(undefined, SECRET, 1500)).toBeNull();
	});
});

describe('rate limiter', () => {
	test('blocks after the limit, then recovers when the window passes', () => {
		const limiter = createRateLimiter(3, 1000);
		for (let i = 0; i < 3; i++) {
			expect(limiter.isBlocked('ip', 0)).toBe(false);
			limiter.fail('ip', 0);
		}
		expect(limiter.isBlocked('ip', 500)).toBe(true);
		expect(limiter.isBlocked('other', 500)).toBe(false);
		expect(limiter.isBlocked('ip', 1500)).toBe(false);
	});

	test('a success clears the counter', () => {
		const limiter = createRateLimiter(2, 1000);
		limiter.fail('ip', 0);
		limiter.reset('ip');
		limiter.fail('ip', 0);
		expect(limiter.isBlocked('ip', 1)).toBe(false);
	});
});
