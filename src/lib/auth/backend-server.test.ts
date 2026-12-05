import { describe, expect, test } from 'vitest';
import { allowedBackendPath, cookieSeconds } from './backend-server';

describe('the calls this site passes on to the backend', () => {
	test('only the listed calls go through', () => {
		expect(allowedBackendPath('GET', 'auth/profile')).toBe('/api/auth/profile');
		expect(allowedBackendPath('PATCH', 'auth/profile')).toBe('/api/auth/profile');
		expect(allowedBackendPath('POST', 'auth/logout')).toBe('/api/auth/logout');
		expect(allowedBackendPath('get', '/auth/profile/')).toBe('/api/auth/profile');
	});

	test('anything else is refused: other paths, other methods, ways around the list', () => {
		expect(allowedBackendPath('DELETE', 'auth/profile')).toBeNull();
		expect(allowedBackendPath('GET', 'auth/logout')).toBeNull();
		expect(allowedBackendPath('POST', 'auth/login')).toBeNull();
		expect(allowedBackendPath('GET', 'admin/users')).toBeNull();
		expect(allowedBackendPath('GET', '../auth/profile')).toBeNull();
		expect(allowedBackendPath('GET', 'auth/profile/../../admin')).toBeNull();
		expect(allowedBackendPath('GET', '')).toBeNull();
	});
});

describe('how long the token cookie lives', () => {
	const now = Date.parse('2026-12-05T00:00:00Z');

	test('until the backend token ends', () => {
		expect(cookieSeconds('2026-12-05T01:00:00Z', now)).toBe(3600);
	});

	test('a minute at least, two weeks at most', () => {
		expect(cookieSeconds('2026-12-04T00:00:00Z', now)).toBe(60);
		expect(cookieSeconds('2030-01-01T00:00:00Z', now)).toBe(60 * 60 * 24 * 14);
	});

	test('eight hours when the backend gives no time', () => {
		expect(cookieSeconds(undefined, now)).toBe(8 * 3600);
		expect(cookieSeconds('nonsense', now)).toBe(8 * 3600);
	});
});
