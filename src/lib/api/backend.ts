import { queryOptions } from '@tanstack/svelte-query';
import { createHttp, isApiError, sendJson } from './client';
import { getQueryClient } from './query-client';
import { authStore, type BackendRole } from '../state/auth';

/**
 * The separate backend, reached THROUGH this website's own server (/api/backend/...). The browser never talks to the backend
 * directly and never holds its token: the server keeps the token in an httpOnly cookie and adds it to each call.
 */
export const backend = createHttp({ baseURL: '/api/backend' });

// A refused session (ended, signed out elsewhere) means this browser is not signed in any more.
backend.interceptors.response.use(undefined, (error: unknown) => {
	if (isApiError(error) && error.status === 401) clearSession();
	return Promise.reject(error);
});

/** Forgets the person here, and everything that was read for them. */
function clearSession(): void {
	authStore.getState().clear();
	getQueryClient().removeQueries({ queryKey: ['backend'] });
}

// ---- Types (as the backend sends them) ---------------------------------------------------------

export interface LoginAnswer {
	role: 'admin' | 'compounder' | 'patient';
	phone: string;
	name: string;
}

export interface Profile {
	id: string;
	role: string;
	phone: string;
	countryCode: string;
	locale: 'EN' | 'BN';
	profile: {
		fullName: string;
		specialty?: string | null;
		photoUrl: string | null;
		photoAlt?: string | null;
		availableForCall?: boolean;
		email: string | null;
		[field: string]: unknown;
	};
}

/** What can be changed on one's own profile. Send only the fields that changed. */
export interface ProfileChanges {
	fullName?: string;
	dateOfBirth?: string;
	gender?: 'MALE' | 'FEMALE' | 'OTHER';
	bloodGroup?: string;
	email?: string;
	address?: string;
	photoUrl?: string | null;
	emergencyContactName?: string;
	emergencyContactPhone?: string;
	locale?: 'EN' | 'BN';
}

export const backendKeys = {
	profile: () => ['backend', 'profile'] as const,
};

// ---- Calls -------------------------------------------------------------------------------------

/**
 * Signs in with a phone number (01712345678 or +8801712345678) and the code. The website's server checks them with the
 * backend and starts the session (cookies); what comes back is only who signed in.
 */
export async function login(phone: string, otp: string): Promise<LoginAnswer> {
	const answer = await sendJson<LoginAnswer>('post', '/api/auth/backend-login', { phone, otp });
	authStore.getState().setUser({ role: (answer.role === 'admin' ? 'DOCTOR' : answer.role.toUpperCase()) as BackendRole, name: answer.name, phone: answer.phone });
	return answer;
}

export const fetchProfile = async (): Promise<Profile> => (await backend.get<Profile>('/auth/profile')).data;

/** Saves changes to one's own profile and puts the answer in the cache, so every screen showing it updates. */
export async function updateProfile(changes: ProfileChanges): Promise<Profile> {
	const saved = (await backend.patch<Profile>('/auth/profile', changes)).data;
	getQueryClient().setQueryData(backendKeys.profile(), saved);
	return saved;
}

/** Signs out. The person is signed out here even when the backend cannot be reached. */
export async function logout(): Promise<void> {
	try {
		await backend.post('/auth/logout');
	} finally {
		clearSession();
	}
}

/** Query for the signed-in person's profile (the cookie decides who). */
export const profileQuery = () => queryOptions({ queryKey: backendKeys.profile(), queryFn: fetchProfile });
