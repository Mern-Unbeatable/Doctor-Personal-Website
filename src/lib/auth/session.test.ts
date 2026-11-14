import { describe, expect, test } from 'vitest';
import {
	checkCredentials,
	createRateLimiter,
	getAuthConfig,
	hashPassword,
	signSession,
	verifyPassword,
	verifySession,
} from './session';

const SECRET = 'test-secret-test-secret-test-secret-1234';

describe('password hashing', () => {
	test('verifies the right password and rejects a wrong one', async () => {
		const hash = await hashPassword('Correct-Horse-9');
		expect(hash).toMatch(/^scrypt:[0-9a-f]+:[0-9a-f]+$/);
		expect(await verifyPassword('Correct-Horse-9', hash)).toBe(true);
		expect(await verifyPassword('correct-horse-9', hash)).toBe(false);
	});

	test('the same password hashes differently each time (salted)', async () => {
		expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
	});

	test('a malformed stored hash never verifies', async () => {
		expect(await verifyPassword('x', '')).toBe(false);
		expect(await verifyPassword('x', 'plain-text')).toBe(false);
		expect(await verifyPassword('x', 'scrypt:zz:zz')).toBe(false);
	});
});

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

describe('auth config', () => {
	test('is null until email, hash and a long secret are all set', () => {
		expect(getAuthConfig({})).toBeNull();
		expect(getAuthConfig({ DOCTOR_EMAIL: 'a@b.com', DOCTOR_PASSWORD_HASH: 'scrypt:aa:bb', AUTH_SECRET: 'short' })).toBeNull();
		const config = getAuthConfig({
			DOCTOR_EMAIL: ' Doctor@Gmail.com ',
			DOCTOR_PASSWORD_HASH: 'scrypt:aa:bb',
			AUTH_SECRET: SECRET,
		});
		expect(config?.email).toBe('doctor@gmail.com');
	});
});

describe('checkCredentials', () => {
	test('accepts the doctor, ignores email case, rejects everyone else', async () => {
		const config = {
			email: 'doctor@gmail.com',
			passwordHash: await hashPassword('Secret-123'),
			secret: SECRET,
		};
		expect(await checkCredentials(config, 'Doctor@Gmail.com', 'Secret-123')).toBe(true);
		expect(await checkCredentials(config, 'doctor@gmail.com', 'nope')).toBe(false);
		expect(await checkCredentials(config, 'other@gmail.com', 'Secret-123')).toBe(false);
		expect(await checkCredentials(config, '', '')).toBe(false);
	});
});

describe('plain DOCTOR_PASSWORD (no hash needed)', () => {
	test('is enough on its own, together with the email and a long secret', () => {
		const config = getAuthConfig({ DOCTOR_EMAIL: 'Dr@Gmail.com', DOCTOR_PASSWORD: '123456', AUTH_SECRET: SECRET });
		expect(config).toMatchObject({ email: 'dr@gmail.com', password: '123456' });
		expect(getAuthConfig({ DOCTOR_EMAIL: 'dr@gmail.com', DOCTOR_PASSWORD: '123456', AUTH_SECRET: 'short' })).toBeNull();
		expect(getAuthConfig({ DOCTOR_EMAIL: 'dr@gmail.com', DOCTOR_PASSWORD: '   ', AUTH_SECRET: SECRET })).toBeNull();
	});

	test('logs in with the exact password and email, and nothing else', async () => {
		const config = { email: 'dr@gmail.com', password: '123456', secret: SECRET };
		expect(await checkCredentials(config, 'DR@gmail.com', '123456')).toBe(true);
		expect(await checkCredentials(config, 'dr@gmail.com', '1234567')).toBe(false);
		expect(await checkCredentials(config, 'dr@gmail.com', '12345')).toBe(false);
		expect(await checkCredentials(config, 'dr@gmail.com', '')).toBe(false);
		expect(await checkCredentials(config, 'other@gmail.com', '123456')).toBe(false);
	});

	test('the plain password wins when both are set, and a hash still works on its own', async () => {
		const both = getAuthConfig({ DOCTOR_EMAIL: 'dr@gmail.com', DOCTOR_PASSWORD: 'plain-one', DOCTOR_PASSWORD_HASH: await hashPassword('hashed-one'), AUTH_SECRET: SECRET })!;
		expect(await checkCredentials(both, 'dr@gmail.com', 'plain-one')).toBe(true);
		expect(await checkCredentials(both, 'dr@gmail.com', 'hashed-one')).toBe(false);
		const hashOnly = getAuthConfig({ DOCTOR_EMAIL: 'dr@gmail.com', DOCTOR_PASSWORD_HASH: await hashPassword('hashed-one'), AUTH_SECRET: SECRET })!;
		expect(await checkCredentials(hashOnly, 'dr@gmail.com', 'hashed-one')).toBe(true);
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
