import { createHttp, isApiError } from './client';
import { getQueryClient } from './query-client';
import { authStore, liveToken, type BackendUser } from '../state/auth';

/**
 * The separate backend (BACKEND_API_URL, for example https://doctor-api.maktechgroup.tech): the browser calls it directly with
 * a bearer token. Its address is given by the server when a page opens (setBackendUrl), so it can change without a rebuild.
 * The backend must allow this website's address (CORS). The calls themselves are in ./api.ts.
 */
export const backend = createHttp({ withCredentials: false, sourceHeader: false });

/** Points the backend instance at its address. Called by the pages that sign in or use the backend. */
export function setBackendUrl(url: string): void {
	backend.defaults.baseURL = url.trim().replace(/\/+$/, '') || undefined;
}

backend.interceptors.request.use((config) => {
	const token = liveToken();
	if (token && !config.headers.has('Authorization')) config.headers.set('Authorization', `Bearer ${token}`);
	return config;
});

// A refused token (ended, signed out elsewhere) means this browser is not signed in any more.
backend.interceptors.response.use(undefined, (error: unknown) => {
	if (isApiError(error) && error.status === 401 && authStore.getState().token) clearSession();
	return Promise.reject(error);
});

/** Forgets the person here, and everything that was read with the token. */
export function clearSession(): void {
	authStore.getState().signOut();
	getQueryClient().removeQueries({ queryKey: ['backend'] });
}

// ---- Types (as the backend sends them) ---------------------------------------------------------

export interface LoginAnswer {
	token: string;
	expiresAt: string;
	user: BackendUser;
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

// ---- FAQ ---------------------------------------------------------------------------------------------------------

/** A text in both languages, as the backend keeps it. */
export interface Bilingual {
	en: string;
	bn: string;
}

export interface FaqRecord {
	id: string;
	doctorId: string;
	question: Bilingual;
	answer: Bilingual;
	sortOrder: number;
	/** Shown in the FAQ strip on the home page. */
	onHomePage: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface FaqList {
	items: FaqRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** What is sent to add a question. (`onHomePage` cannot be sent: the backend sets it and refuses it in a body.) */
export interface FaqBody {
	question: Bilingual;
	answer: Bilingual;
	sortOrder?: number;
}

/** What is sent to change one: only the fields that change. */
export type FaqChanges = Partial<FaqBody>;
