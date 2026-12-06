import { describe, expect, test } from 'vitest';
import { cookieText, readCookie, secondsToKeep } from './cookie-storage';

describe('cookie storage', () => {
	test('writes a site-only cookie, Secure on https', () => {
		const text = cookieText('s', '{"a":1}', { maxAge: 3600, secure: true });
		expect(text).toContain('s=%7B%22a%22%3A1%7D');
		expect(text).toContain('Path=/');
		expect(text).toContain('SameSite=Strict');
		expect(text).toContain('Max-Age=3600');
		expect(text).toContain('Secure');
		expect(cookieText('s', 'x', { maxAge: 5, secure: false })).not.toContain('Secure');
	});

	test('a negative time removes the cookie', () => {
		expect(cookieText('s', '', { maxAge: -5, secure: false })).toContain('Max-Age=0');
	});

	test('reads one cookie out of the header', () => {
		const header = `other=1; s=${encodeURIComponent('{"a":1}')}; last=2`;
		expect(readCookie(header, 's')).toBe('{"a":1}');
		expect(readCookie(header, 'missing')).toBeNull();
		expect(readCookie('s=%E0%A4%A', 's')).toBeNull();
	});

	test('lasts until the session ends, and is removed when there is no token', () => {
		const now = Date.parse('2026-12-06T00:00:00Z');
		const stored = (state: object) => JSON.stringify({ state, version: 0 });
		expect(secondsToKeep(stored({ token: 't', expiresAt: '2026-12-06T01:00:00Z' }), now)).toBe(3600);
		expect(secondsToKeep(stored({ token: 't', expiresAt: '2026-12-05T00:00:00Z' }), now)).toBe(0);
		expect(secondsToKeep(stored({ token: 't', expiresAt: null }), now)).toBe(86400);
		expect(secondsToKeep(stored({ token: null, expiresAt: null }), now)).toBe(0);
		expect(secondsToKeep('not json', now)).toBe(0);
	});
});
