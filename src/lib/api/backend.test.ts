import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { backend, fetchProfile, logout, updateProfile, type Profile } from './backend';
import { getQueryClient } from './query-client';
import { authStore } from '../state/auth';

const PROFILE = { id: 'u1', role: 'DOCTOR', phone: '+8801712345678', countryCode: '+880', locale: 'EN', profile: { fullName: 'Dr. Kalam', photoUrl: null, email: null } } as Profile;

const seen: InternalAxiosRequestConfig[] = [];
let answer: (config: InternalAxiosRequestConfig) => { status: number; data: unknown } = () => ({ status: 200, data: {} });
const adapter: AxiosAdapter = async (config) => {
	seen.push(config);
	const { status, data } = answer(config);
	const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;
	if (status >= 200 && status < 300) return response;
	throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
};

const originalAdapter = backend.defaults.adapter;
beforeEach(() => {
	seen.length = 0;
	authStore.getState().setUser({ role: 'DOCTOR', name: 'Dr. Kalam', phone: '+8801712345678' });
	backend.defaults.adapter = adapter;
});
afterEach(() => {
	backend.defaults.adapter = originalAdapter;
});

describe('the backend, reached through this website', () => {
	test('calls go to this website under /api/backend, with cookies and no token in the browser', async () => {
		answer = () => ({ status: 200, data: PROFILE });
		await fetchProfile();
		await updateProfile({ fullName: 'kamrul' });
		for (const config of seen) {
			expect(config.baseURL).toBe('/api/backend');
			expect(config.withCredentials).toBe(true);
			expect(config.headers.has('Authorization')).toBe(false);
		}
		expect(seen[0]!.url).toBe('/auth/profile');
		expect(seen[1]!.method).toBe('patch');
		expect(JSON.parse(seen[1]!.data)).toEqual({ fullName: 'kamrul' });
		// A write carries the request-source header the server checks.
		expect(seen[1]!.headers.get('X-Requested-With')).toBe('dashboard');
	});

	test('a saved profile goes into the cache', async () => {
		// In a browser the cache is one shared client (on the server every call gets a fresh one).
		vi.stubGlobal('window', {});
		answer = () => ({ status: 200, data: { ...PROFILE, profile: { ...PROFILE.profile, fullName: 'kamrul' } } });
		await updateProfile({ fullName: 'kamrul' });
		expect((getQueryClient().getQueryData(['backend', 'profile']) as Profile).profile.fullName).toBe('kamrul');
		vi.unstubAllGlobals();
	});

	test('a 401 signs this browser out', async () => {
		answer = () => ({ status: 401, data: { error: 'Not signed in.' } });
		await expect(fetchProfile()).rejects.toMatchObject({ status: 401 });
		expect(authStore.getState().user).toBeNull();
	});

	test('logout signs out here even when the server fails', async () => {
		answer = () => ({ status: 500, data: {} });
		await expect(logout()).rejects.toMatchObject({ status: 500 });
		expect(authStore.getState().user).toBeNull();
	});
});
