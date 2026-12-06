import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fetchProfile, login, logout, updateProfile } from './api';
import { backend, setBackendUrl, type LoginAnswer, type Profile } from './backend';
import { getQueryClient } from './query-client';
import { authStore, isLive } from '../state/auth';

const USER = { id: 'u1', role: 'DOCTOR', name: 'Dr. Kalam', phone: '+8801712345678', countryCode: '+880' };
const SESSION: LoginAnswer = { token: 'tok-1', expiresAt: '2999-01-01T00:00:00.000Z', user: USER };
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
	authStore.getState().signOut();
	setBackendUrl('https://doctor-api.maktechgroup.tech/');
	backend.defaults.adapter = adapter;
});
afterEach(() => {
	backend.defaults.adapter = originalAdapter;
});

describe('backend sign-in', () => {
	test('calls go to the backend address (a trailing slash is ignored)', async () => {
		answer = () => ({ status: 200, data: PROFILE });
		await fetchProfile();
		expect(seen[0]!.baseURL).toBe('https://doctor-api.maktechgroup.tech');
		expect(seen[0]!.url).toBe('/api/auth/profile');
	});

	test('login sends phone and otp, and keeps the token and the person', async () => {
		answer = () => ({ status: 200, data: SESSION });
		await login('01712345678', '111111');
		expect(seen[0]!.url).toBe('/api/auth/login');
		expect(JSON.parse(seen[0]!.data)).toEqual({ phone: '01712345678', otp: '111111' });
		expect(authStore.getState().token).toBe('tok-1');
		expect(authStore.getState().user?.name).toBe('Dr. Kalam');
	});

	test('a request carries the bearer token, no cookies and no site-only header', async () => {
		authStore.getState().signIn(SESSION);
		answer = () => ({ status: 200, data: PROFILE });
		await fetchProfile();
		await updateProfile({ fullName: 'kamrul' });
		for (const config of seen) {
			expect(config.headers.get('Authorization')).toBe('Bearer tok-1');
			expect(config.headers.has('X-Requested-With')).toBe(false);
			expect(config.withCredentials).toBe(false);
		}
		expect(seen[1]!.method).toBe('patch');
		expect(JSON.parse(seen[1]!.data)).toEqual({ fullName: 'kamrul' });
	});

	test('no token is sent when none is kept, or when it has ended', async () => {
		answer = () => ({ status: 200, data: PROFILE });
		await fetchProfile();
		authStore.getState().signIn({ ...SESSION, expiresAt: '2000-01-01T00:00:00.000Z' });
		await fetchProfile();
		for (const config of seen) expect(config.headers.has('Authorization')).toBe(false);
	});

	test('a saved profile goes into the cache', async () => {
		// In a browser the cache is one shared client (on the server every call gets a fresh one).
		vi.stubGlobal('window', {});
		authStore.getState().signIn(SESSION);
		answer = () => ({ status: 200, data: { ...PROFILE, profile: { ...PROFILE.profile, fullName: 'kamrul' } } });
		await updateProfile({ fullName: 'kamrul' });
		expect((getQueryClient().getQueryData(['backend', 'profile']) as Profile).profile.fullName).toBe('kamrul');
		vi.unstubAllGlobals();
	});

	test('a 401 signs this browser out', async () => {
		authStore.getState().signIn(SESSION);
		answer = () => ({ status: 401, data: { message: 'Unauthorized' } });
		await expect(fetchProfile()).rejects.toMatchObject({ status: 401, message: 'Unauthorized' });
		expect(authStore.getState().token).toBeNull();
	});

	test('logout signs out here even when the backend fails', async () => {
		authStore.getState().signIn(SESSION);
		answer = () => ({ status: 500, data: {} });
		await expect(logout()).rejects.toMatchObject({ status: 500 });
		expect(authStore.getState().token).toBeNull();
		expect(authStore.getState().user).toBeNull();
	});
});

describe('isLive', () => {
	test('needs a token that has not ended', () => {
		expect(isLive({ token: null, expiresAt: null })).toBe(false);
		expect(isLive({ token: 'a', expiresAt: '2999-01-01T00:00:00Z' })).toBe(true);
		expect(isLive({ token: 'a', expiresAt: '2000-01-01T00:00:00Z' })).toBe(false);
		expect(isLive({ token: 'a', expiresAt: null })).toBe(true);
	});
});
