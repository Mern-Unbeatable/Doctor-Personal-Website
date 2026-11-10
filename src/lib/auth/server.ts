import { getAuthConfig, type AuthConfig } from './session';

/** Server-only: reads the doctor login from the runtime environment. */
export function loadAuthConfig(): AuthConfig | null {
	return getAuthConfig({
		DOCTOR_EMAIL: process.env.DOCTOR_EMAIL ?? import.meta.env.DOCTOR_EMAIL,
		DOCTOR_PASSWORD: process.env.DOCTOR_PASSWORD ?? import.meta.env.DOCTOR_PASSWORD,
		DOCTOR_PASSWORD_HASH: process.env.DOCTOR_PASSWORD_HASH ?? import.meta.env.DOCTOR_PASSWORD_HASH,
		AUTH_SECRET: process.env.AUTH_SECRET ?? import.meta.env.AUTH_SECRET,
	});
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
