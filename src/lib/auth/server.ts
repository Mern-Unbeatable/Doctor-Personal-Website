import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dataDir } from '../store/paths';

const MIN_SECRET_LENGTH = 32;

/**
 * The secret that signs the dashboard cookie when AUTH_SECRET is not set (a backend does the signing in, so nothing else is
 * needed here). It is made once and kept in the data folder; if that cannot be written it lasts until the server restarts.
 */
function generatedSecret(): string {
	const held = globalThis as { __authSecret?: string };
	if (held.__authSecret) return held.__authSecret;
	const file = path.join(dataDir(), 'auth-secret.key');
	try {
		const saved = readFileSync(file, 'utf8').trim();
		if (saved.length >= MIN_SECRET_LENGTH) return (held.__authSecret = saved);
	} catch {
		/* not made yet */
	}
	const secret = randomBytes(32).toString('hex');
	try {
		mkdirSync(dataDir(), { recursive: true });
		writeFileSync(file, secret, { mode: 0o600 });
	} catch {
		/* read-only disk: kept in memory */
	}
	return (held.__authSecret = secret);
}

/** What signs the dashboard's session cookie. Who is signed in is the backend's business; nothing else is set up here. */
export interface AuthConfig {
	/** Stands for the doctor in the session cookie (the person's own details come from the backend). */
	email: string;
	secret: string;
}

/** Server-only. AUTH_SECRET when it is set (32 characters or more); otherwise a secret made once and kept in the data folder. */
export function loadAuthConfig(): AuthConfig {
	const given = (process.env.AUTH_SECRET ?? import.meta.env.AUTH_SECRET ?? '').trim();
	return { email: 'doctor', secret: given.length >= MIN_SECRET_LENGTH ? given : generatedSecret() };
}

export const PRIVATE_HEADERS = {
	'Cache-Control': 'private, no-store',
	'X-Robots-Tag': 'noindex, nofollow',
} as const;

/**
 * True when the visitor reached us over https, directly or through a reverse proxy that says so.
 * The "Secure" cookie flag needs this: a Secure cookie set over plain http is dropped by the browser.
 */
export function isSecureRequest(request: Request): boolean {
	if (new URL(request.url).protocol === 'https:') return true;
	return (request.headers.get('x-forwarded-proto') ?? '').split(',')[0]?.trim().toLowerCase() === 'https';
}
