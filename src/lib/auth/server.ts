import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dataDir } from '../store/paths';
<<<<<<< HEAD
<<<<<<< HEAD
=======
=======
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
import { backendEnabled } from './backend-server';
import { getAuthConfig, type AuthConfig } from './session';
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83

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

<<<<<<< HEAD
<<<<<<< HEAD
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
=======
=======
>>>>>>> 33a6d5853229356aa7f5ce646781cd81db80e00b
/** Server-only: reads the doctor login from the runtime environment. */
export function loadAuthConfig(): AuthConfig | null {
	const full = readAuthEnv();
	if (full) return full;
	// With a backend, no email, password or secret has to be set here.
	if (!backendEnabled()) return null;
	const secret = (process.env.AUTH_SECRET ?? import.meta.env.AUTH_SECRET ?? '').trim();
	return { email: 'backend', passwordHash: 'none', secret: secret.length >= MIN_SECRET_LENGTH ? secret : generatedSecret(), backendOnly: true };
}

function readAuthEnv(): AuthConfig | null {
	return getAuthConfig({
		DOCTOR_EMAIL: process.env.DOCTOR_EMAIL ?? import.meta.env.DOCTOR_EMAIL,
		DOCTOR_PASSWORD: process.env.DOCTOR_PASSWORD ?? import.meta.env.DOCTOR_PASSWORD,
		DOCTOR_PASSWORD_HASH: process.env.DOCTOR_PASSWORD_HASH ?? import.meta.env.DOCTOR_PASSWORD_HASH,
		AUTH_SECRET: process.env.AUTH_SECRET ?? import.meta.env.AUTH_SECRET,
	});
>>>>>>> 70fc930255e815e5dea15f10811a3fbae0e75b83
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
