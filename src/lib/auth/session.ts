import { createHmac, timingSafeEqual } from 'node:crypto';

/** Server-only helpers for the dashboard's session cookie. Signing in is the backend's job; this only signs and checks the cookie. */

/** The doctor (admin) or the doctor's assistant (compounder). */
export type Role = 'admin' | 'compounder';
export interface SessionUser {
	email: string;
	role: Role;
	/** The compounder's phone number, with the country code. */
	phone?: string;
}

export const SESSION_COOKIE = 'dr_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
<<<<<<< HEAD
=======
const MIN_SECRET_LENGTH = 32;
const SCRYPT_KEY_LENGTH = 64;

/** The doctor's login. Give either `password` (plain text from DOCTOR_PASSWORD) or `passwordHash`. */
export interface AuthConfig {
	email: string;
	password?: string;
	passwordHash?: string;
	secret: string;
	/** True when a separate backend does all the signing in: there is no email and password here, only the cookie secret. */
	backendOnly?: boolean;
}

type Env = Record<string, string | undefined>;

/**
 * Reads the doctor's login from environment variables; null when it is not fully set up.
 * DOCTOR_PASSWORD (plain text) is the simple way; DOCTOR_PASSWORD_HASH still works, and the plain
 * password wins when both are set. The password is never trimmed, so spaces in it count.
 */
export function getAuthConfig(env: Env): AuthConfig | null {
	const email = env.DOCTOR_EMAIL?.trim().toLowerCase();
	const password = env.DOCTOR_PASSWORD && env.DOCTOR_PASSWORD.trim() !== '' ? env.DOCTOR_PASSWORD : undefined;
	const passwordHash = env.DOCTOR_PASSWORD_HASH?.trim() || undefined;
	const secret = env.AUTH_SECRET?.trim();
	if (!email || !(password || passwordHash) || !secret || secret.length < MIN_SECRET_LENGTH) return null;
	return { email, password, passwordHash, secret };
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

/** Constant-time comparison of two strings of any length. */
function sameText(a: string, b: string): boolean {
	return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

/** Checks both fields, always doing the password work so timing does not reveal a wrong email. */
export async function checkCredentials(config: AuthConfig, email: string, password: string): Promise<boolean> {
	const passwordOk =
		config.password !== undefined
			? sameText(password, config.password)
			: await verifyPassword(password, config.passwordHash ?? '');
	const emailOk = email.trim().toLowerCase() === config.email;
	return passwordOk && emailOk;
}
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83

function sign(payload: string, secret: string): string {
	return createHmac('sha256', secret).update(payload).digest('base64url');
}

/** `nowMs` is injectable for tests. */
export function signSession(
	email: string,
	secret: string,
	nowMs = Date.now(),
	maxAgeSeconds = SESSION_MAX_AGE_SECONDS,
	who: { role?: Role; phone?: string } = {},
): string {
	const payload = Buffer.from(JSON.stringify({ email, role: who.role ?? 'admin', phone: who.phone, exp: nowMs + maxAgeSeconds * 1000 })).toString('base64url');
	return `${payload}.${sign(payload, secret)}`;
}

export function verifySession(token: string | undefined, secret: string, nowMs = Date.now()): SessionUser | null {
	if (!token) return null;
	const [payload, signature, extra] = token.split('.');
	if (!payload || !signature || extra !== undefined) return null;
	const expected = Buffer.from(sign(payload, secret));
	const given = Buffer.from(signature);
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
	try {
		const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { email?: unknown; role?: unknown; phone?: unknown; exp?: unknown };
		if (typeof data.email !== 'string' || typeof data.exp !== 'number' || data.exp <= nowMs) return null;
		// A session made before compounders existed had no role: it was the doctor's.
		const role: Role = data.role === 'compounder' ? 'compounder' : 'admin';
		return { email: data.email, role, ...(typeof data.phone === 'string' ? { phone: data.phone } : {}) };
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
