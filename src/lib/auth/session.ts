import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/** Server-only helpers for the doctor's private dashboard login. */

export const SESSION_COOKIE = 'dr_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
const MIN_SECRET_LENGTH = 32;
const SCRYPT_KEY_LENGTH = 64;

export interface AuthConfig {
	email: string;
	passwordHash: string;
	secret: string;
}

type Env = Record<string, string | undefined>;

/** Reads the doctor's login from environment variables; null when it is not fully set up. */
export function getAuthConfig(env: Env): AuthConfig | null {
	const email = env.DOCTOR_EMAIL?.trim().toLowerCase();
	const passwordHash = env.DOCTOR_PASSWORD_HASH?.trim();
	const secret = env.AUTH_SECRET?.trim();
	if (!email || !passwordHash || !secret || secret.length < MIN_SECRET_LENGTH) return null;
	return { email, passwordHash, secret };
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		scrypt(password, salt, SCRYPT_KEY_LENGTH, (error, key) => (error ? reject(error) : resolve(key)));
	});
}

/** Returns `scrypt:<salt hex>:<hash hex>`; safe to keep in an environment variable. */
export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await derive(password, salt);
	return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const match = /^scrypt:([0-9a-f]+):([0-9a-f]+)$/.exec(stored);
	if (!match) return false;
	const expected = Buffer.from(match[2]!, 'hex');
	if (expected.length !== SCRYPT_KEY_LENGTH) return false;
	const actual = await derive(password, Buffer.from(match[1]!, 'hex'));
	return timingSafeEqual(actual, expected);
}

/** Checks both fields, always doing the password work so timing does not reveal a wrong email. */
export async function checkCredentials(config: AuthConfig, email: string, password: string): Promise<boolean> {
	const passwordOk = await verifyPassword(password, config.passwordHash);
	const emailOk = email.trim().toLowerCase() === config.email;
	return passwordOk && emailOk;
}

function sign(payload: string, secret: string): string {
	return createHmac('sha256', secret).update(payload).digest('base64url');
}

/** `nowMs` is injectable for tests. */
export function signSession(
	email: string,
	secret: string,
	nowMs = Date.now(),
	maxAgeSeconds = SESSION_MAX_AGE_SECONDS,
): string {
	const payload = Buffer.from(JSON.stringify({ email, exp: nowMs + maxAgeSeconds * 1000 })).toString('base64url');
	return `${payload}.${sign(payload, secret)}`;
}

export function verifySession(
	token: string | undefined,
	secret: string,
	nowMs = Date.now(),
): { email: string } | null {
	if (!token) return null;
	const [payload, signature, extra] = token.split('.');
	if (!payload || !signature || extra !== undefined) return null;
	const expected = Buffer.from(sign(payload, secret));
	const given = Buffer.from(signature);
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
	try {
		const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { email?: unknown; exp?: unknown };
		if (typeof data.email !== 'string' || typeof data.exp !== 'number' || data.exp <= nowMs) return null;
		return { email: data.email };
	} catch {
		return null;
	}
}

/**
 * Per-instance failed-login limiter. On serverless hosting each instance has its own memory,
 * so this slows guessing down but is not a hard global limit.
 */
export function createRateLimiter(maxFailures: number, windowMs: number) {
	const failures = new Map<string, { count: number; first: number }>();
	return {
		isBlocked(key: string, now = Date.now()): boolean {
			const entry = failures.get(key);
			if (!entry) return false;
			if (now - entry.first >= windowMs) {
				failures.delete(key);
				return false;
			}
			return entry.count >= maxFailures;
		},
		fail(key: string, now = Date.now()): void {
			const entry = failures.get(key);
			if (!entry || now - entry.first >= windowMs) failures.set(key, { count: 1, first: now });
			else entry.count += 1;
		},
		reset(key: string): void {
			failures.delete(key);
		},
	};
}
