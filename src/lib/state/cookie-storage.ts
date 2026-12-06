import type { StateStorage } from 'zustand/middleware';

/**
 * A Zustand storage that keeps the value in a cookie (instead of sessionStorage). The cookie belongs to this website only
 * (Secure on https, SameSite=Strict, so it is never sent along with a request that came from another site), and it ends when the
 * session's own `expiresAt` says so. A cookie set from the page cannot be httpOnly: only the server (or the backend) can set that.
 */

const DAY_SECONDS = 24 * 60 * 60;

/** The Set-Cookie text for a name and value: `maxAge` in seconds (0 or less removes it). */
export function cookieText(name: string, value: string, options: { maxAge: number; secure: boolean }): string {
	const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'SameSite=Strict', `Max-Age=${Math.max(0, Math.floor(options.maxAge))}`];
	if (options.secure) parts.push('Secure');
	return parts.join('; ');
}

/** One cookie's value from a `document.cookie` string, or null. */
export function readCookie(header: string, name: string): string | null {
	for (const piece of header.split(';')) {
		const [key, ...rest] = piece.trim().split('=');
		if (key === name) {
			try {
				return decodeURIComponent(rest.join('='));
			} catch {
				return null;
			}
		}
	}
	return null;
}

/** How many seconds the stored session lasts: until its `expiresAt` (a day when it gives none); 0 when there is no token. */
export function secondsToKeep(stored: string, now = Date.now()): number {
	try {
		const state = (JSON.parse(stored) as { state?: { token?: unknown; expiresAt?: unknown } }).state;
		if (!state?.token) return 0;
		const ends = typeof state.expiresAt === 'string' ? Date.parse(state.expiresAt) : Number.NaN;
		return Number.isNaN(ends) ? DAY_SECONDS : Math.max(0, Math.floor((ends - now) / 1000));
	} catch {
		return 0;
	}
}

/** The cookie as a Zustand storage. Throws when there is no document (the server), which zustand takes as "no storage here". */
export function cookieStorage(): StateStorage {
	if (typeof document === 'undefined') throw new Error('no cookies here');
	const secure = () => window.location.protocol === 'https:';
	return {
		getItem: (name) => readCookie(document.cookie, name),
		setItem: (name, value) => {
			document.cookie = cookieText(name, value, { maxAge: secondsToKeep(value), secure: secure() });
		},
		removeItem: (name) => {
			document.cookie = cookieText(name, '', { maxAge: 0, secure: secure() });
		},
	};
}
