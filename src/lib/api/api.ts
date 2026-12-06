import { queryOptions } from '@tanstack/svelte-query';
import { backend, type LoginAnswer, type Profile, type ProfileChanges } from './backend';
import { asSource, getJson, rawRequest, sendJson, type RawResponse } from './client';
import { clearSession } from './backend';
import { getQueryClient } from './query-client';
import { authStore, liveToken } from '../state/auth';

/**
 * THE one place for the website's API. Every address is in PATHS, every call is a function here, and every call goes through
 * axios (./client.ts for this website's own server, ./backend.ts for the separate backend). A screen imports from this file
 * and never writes a URL or calls fetch itself. To change an address, change it here.
 */

// ---- Addresses ------------------------------------------------------------------------------------------------------

export const PATHS = {
	/** This website's own server (same address as the pages). */
	site: {
		slots: '/api/booking/slots',
		appointments: '/api/appointments',
		me: '/api/auth/me',
		phoneLogin: '/api/auth/phone-login',
		phoneCheck: '/api/auth/phone-check',
		phoneSignup: '/api/auth/phone-signup',
		backendSession: '/api/auth/backend-session',
		compounders: '/api/admin/compounders',
		upload: '/api/admin/upload',
		chat: '/api/admin/chat',
		/** The dashboard's lists: /api/admin/appointments, /api/admin/appointments/<id>, and so on. */
		collection: (name: string) => `/api/admin/${name}`,
		item: (name: string, id: string) => `/api/admin/${name}/${encodeURIComponent(id)}`,
	},
	/** The separate backend (its address is BACKEND_API_URL, given to the page by the server). */
	backend: {
		login: '/api/auth/login',
		profile: '/api/auth/profile',
		logout: '/api/auth/logout',
	},
} as const;

/** Every query key, so a screen that saves something knows exactly what to refresh. */
export const queryKeys = {
	slots: (chamber: string, date: string) => ['booking', 'slots', chamber, date] as const,
	compounders: () => ['admin', 'compounders'] as const,
	profile: () => ['backend', 'profile'] as const,
} as const;

const CHAT_TIMEOUT_MS = 90_000;
const UPLOAD_TIMEOUT_MS = 60_000;

// ---- Booking (public) -----------------------------------------------------------------------------------------------

export interface SlotsAnswer {
	taken?: string[];
	full?: boolean;
}

export const getSlots = (chamber: string, date: string): Promise<SlotsAnswer> => getJson<SlotsAnswer>(PATHS.site.slots, { params: { chamber, date } });

export interface SavedAppointment {
	serial?: number;
	date?: string;
	time?: string;
}

/** `url` is only given by a page that saves somewhere else; the website's own address is the default. */
export const saveAppointment = (request: Record<string, unknown>, url: string = PATHS.site.appointments): Promise<SavedAppointment> => sendJson<SavedAppointment>('post', url, request);

// ---- This website's own sign-in and sign-up -------------------------------------------------------------------------

/** Who is signed in to the dashboard (the doctor or a compounder), or nobody: for the navigation bar. */
export const getMe = (): Promise<{ role?: string | null }> => getJson(PATHS.site.me);

export interface PhoneLoginAnswer {
	role?: string;
	phone?: string;
}

export const phoneLogin = (phone: string, code: string): Promise<PhoneLoginAnswer> => sendJson<PhoneLoginAnswer>('post', PATHS.site.phoneLogin, { phone, code });

export const phoneCheck = (phone: string): Promise<{ exists?: boolean }> => sendJson('post', PATHS.site.phoneCheck, { phone });

export const phoneSignup = (body: { phone: string; name: string; code: string }): Promise<{ phone?: string }> => sendJson('post', PATHS.site.phoneSignup, body);

/** After signing in to the backend: this website's server asks the backend who the token belongs to and opens the dashboard's own session. */
export const startLocalSession = (token: string): Promise<{ role?: string; phone?: string; name?: string }> => sendJson('post', PATHS.site.backendSession, { token });

// ---- The separate backend -------------------------------------------------------------------------------------------

/** Signs in with a phone number (01712345678 or +8801712345678) and the code, and keeps the token for this tab. */
export async function login(phone: string, otp: string): Promise<LoginAnswer> {
	const answer = (await backend.post<LoginAnswer>(PATHS.backend.login, { phone, otp })).data;
	authStore.getState().signIn(answer);
	return answer;
}

export const fetchProfile = async (): Promise<Profile> => (await backend.get<Profile>(PATHS.backend.profile)).data;

/** Saves changes to one's own profile and puts the answer in the cache, so every screen showing it updates. */
export async function updateProfile(changes: ProfileChanges): Promise<Profile> {
	const saved = (await backend.patch<Profile>(PATHS.backend.profile, changes)).data;
	getQueryClient().setQueryData(queryKeys.profile(), saved);
	return saved;
}

/** Signs out. The person is signed out here even when the backend cannot be reached. */
export async function logout(): Promise<void> {
	try {
		await backend.post(PATHS.backend.logout);
	} finally {
		clearSession();
	}
}

/** Query for the signed-in person's profile: it only runs while there is a live token. */
export const profileQuery = () => queryOptions({ queryKey: queryKeys.profile(), queryFn: fetchProfile, enabled: liveToken() !== null });

// ---- Dashboard ------------------------------------------------------------------------------------------------------

export const saveCompounders = (compounders: unknown): Promise<unknown> => sendJson('put', PATHS.site.compounders, { compounders });

/** A call the dashboard's own script makes (saves, deletes, moves). It never throws: read `ok` and `status`. */
export const adminRequest = (method: 'get' | 'post' | 'put' | 'delete', url: string, body?: unknown): Promise<RawResponse> => rawRequest(method, url, body);

export const deleteRecord = (collection: string, id: string): Promise<RawResponse> => adminRequest('delete', PATHS.site.item(collection, id));

export const moveRecord = (collection: string, id: string, direction: unknown): Promise<RawResponse> => adminRequest('post', PATHS.site.item(collection, id), { move: direction });

// ---- Assistant chat -------------------------------------------------------------------------------------------------

export const askAssistant = (messages: unknown, endpoint: string = PATHS.site.chat): Promise<{ reply?: string }> =>
	sendJson('post', endpoint, { messages }, { ...asSource('site-chat'), timeout: CHAT_TIMEOUT_MS });

// ---- Uploads --------------------------------------------------------------------------------------------------------

export interface UploadedImage {
	src: string;
	width: number;
	height: number;
}

/** Sends a picture to the website. Gives the stored picture, or the sentence to show when it failed. */
export async function uploadImage(file: File): Promise<UploadedImage | string> {
	const body = new FormData();
	body.append('file', file);
	const answer = await rawRequest('post', PATHS.site.upload, body, { timeout: UPLOAD_TIMEOUT_MS });
	const { src, width, error } = answer.data as { src?: unknown; width?: unknown; error?: unknown };
	if (answer.ok && typeof src === 'string' && src) return { src, width: typeof width === 'number' ? width : 0, height: typeof answer.data.height === 'number' ? answer.data.height : 0 };
	if (answer.status === 0) return 'Could not reach the server.';
	return typeof error === 'string' ? error : 'Upload failed.';
}
