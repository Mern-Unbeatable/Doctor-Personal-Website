import { getAuthConfig, type AuthConfig } from './session';

/** Server-only: reads the doctor login from the runtime environment. */
export function loadAuthConfig(): AuthConfig | null {
	return getAuthConfig({
		DOCTOR_EMAIL: process.env.DOCTOR_EMAIL ?? import.meta.env.DOCTOR_EMAIL,
		DOCTOR_PASSWORD_HASH: process.env.DOCTOR_PASSWORD_HASH ?? import.meta.env.DOCTOR_PASSWORD_HASH,
		AUTH_SECRET: process.env.AUTH_SECRET ?? import.meta.env.AUTH_SECRET,
	});
}

export const PRIVATE_HEADERS = {
	'Cache-Control': 'private, no-store',
	'X-Robots-Tag': 'noindex, nofollow',
} as const;
