import { queryOptions } from '@tanstack/svelte-query';
import { backend, type FaqBody, type FaqChanges, type FaqList, type FaqRecord, type LoginAnswer, type Profile, type ProfileChanges } from './backend';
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
		/** The FAQ: GET (public), POST, PATCH and DELETE (signed in). */
		faq: '/api/faq',
		faqItem: (id: string) => `/api/faq/${encodeURIComponent(id)}`,
	},
} as const;

/** Every query key, so a screen that saves something knows exactly what to refresh. */
export const queryKeys = {
	slots: (chamber: string, date: string) => ['booking', 'slots', chamber, date] as const,
	compounders: () => ['admin', 'compounders'] as const,
	profile: () => ['backend', 'profile'] as const,
	faqs: (page: number) => ['backend', 'faq', 'list', page] as const,
} as const;

/** Everything read for the FAQ screens: refreshed after a save. */
export const FAQ_KEY = ['backend', 'faq'] as const;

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

// ---- This website's own session (the dashboard's cookie) --------------------------------------------------------------

/** Who is signed in to the dashboard (the doctor or a compounder), or nobody: for the navigation bar. */
export const getMe = (): Promise<{ role?: string | null }> => getJson(PATHS.site.me);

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

// ---- FAQ (the separate backend) -------------------------------------------------------------------------------------

export const FAQ_PAGE_SIZE = 50;

/** One page of the FAQ list, in the order the doctor chose (sortOrder). Anyone may read it. */
export const listFaqs = async (page = 1, limit = FAQ_PAGE_SIZE): Promise<FaqList> => (await backend.get<FaqList>(PATHS.backend.faq, { params: { page, limit } })).data;

export const getFaq = async (id: string): Promise<FaqRecord> => (await backend.get<FaqRecord>(PATHS.backend.faqItem(id))).data;

/** Adds a question (both languages). The doctor's token is sent. */
export const createFaq = async (body: FaqBody): Promise<FaqRecord> => (await backend.post<FaqRecord>(PATHS.backend.faq, body)).data;

/** Changes only the fields given. */
export const updateFaq = async (id: string, changes: FaqChanges): Promise<FaqRecord> => (await backend.patch<FaqRecord>(PATHS.backend.faqItem(id), changes)).data;

export const deleteFaq = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.faqItem(id));
};

/** Swaps the places of two questions: each takes the other's sortOrder. */
export async function swapFaqOrder(a: FaqRecord, b: FaqRecord): Promise<void> {
	await updateFaq(a.id, { sortOrder: b.sortOrder });
	await updateFaq(b.id, { sortOrder: a.sortOrder });
}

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
