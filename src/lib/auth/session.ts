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
