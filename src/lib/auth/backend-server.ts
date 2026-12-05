import type { AstroCookies } from 'astro';
import { isSecureRequest } from './server';

/**
 * Server-only. The separate backend is only ever called from this server, never from the browser: no CORS to open up, and
 * the backend's token never reaches page scripts. It lives in an httpOnly cookie, and the browser only talks to this site.
 */

export const BACKEND_COOKIE = 'doctor_backend_token';
const BACKEND_TIMEOUT_MS = 10_000;
const MIN_COOKIE_SECONDS = 60;
const MAX_COOKIE_SECONDS = 60 * 60 * 24 * 14;

/** BACKEND_API_URL from the environment, without a trailing slash. Empty: no backend, the website's own login is used. */
export function backendUrl(): string {
	const raw = process.env.BACKEND_API_URL ?? import.meta.env.BACKEND_API_URL ?? '';
	return String(raw).trim().replace(/\/+$/, '');
}

export const backendEnabled = (): boolean => backendUrl() !== '';

/** The only backend calls the browser may ask this site to make for it (signed in): nothing else is passed on. */
const ALLOWED: ReadonlyArray<{ path: string; methods: readonly string[] }> = [
	{ path: 'auth/profile', methods: ['GET', 'PATCH'] },
	{ path: 'auth/logout', methods: ['POST'] },
];

/** The backend path for a request, or null when it is not one of the allowed calls. */
export function allowedBackendPath(method: string, path: string): string | null {
	const clean = path.replace(/^\/+|\/+$/g, '');
	const rule = ALLOWED.find((item) => item.path === clean);
	return rule && rule.methods.includes(method.toUpperCase()) ? `/api/${clean}` : null;
}

/** How long the cookie lives: until the backend's token ends (a minute at least, two weeks at most). */
export function cookieSeconds(expiresAt: string | undefined, now = Date.now()): number {
	const ends = expiresAt ? Date.parse(expiresAt) : Number.NaN;
	if (Number.isNaN(ends)) return 60 * 60 * 8;
	return Math.min(MAX_COOKIE_SECONDS, Math.max(MIN_COOKIE_SECONDS, Math.floor((ends - now) / 1000)));
}

export function setBackendCookie(cookies: AstroCookies, request: Request, token: string, expiresAt?: string): void {
	cookies.set(BACKEND_COOKIE, token, { httpOnly: true, secure: isSecureRequest(request), sameSite: 'lax', path: '/', maxAge: cookieSeconds(expiresAt) });
}

export const clearBackendCookie = (cookies: AstroCookies): void => cookies.delete(BACKEND_COOKIE, { path: '/' });

/** One call to the backend. Never throws: a backend that cannot be reached comes back as status 0. */
export async function callBackend(path: string, init: { method?: string; token?: string; body?: unknown } = {}): Promise<{ status: number; data: Record<string, unknown> }> {
	try {
		const response = await fetch(`${backendUrl()}${path}`, {
			method: init.method ?? 'GET',
			headers: {
				Accept: 'application/json',
				...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
				...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
			},
			body: init.body === undefined ? undefined : JSON.stringify(init.body),
			signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
		});
		const data = (await response.json().catch(() => ({}))) as unknown;
		return { status: response.status, data: typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : {} };
	} catch {
		return { status: 0, data: {} };
	}
}
