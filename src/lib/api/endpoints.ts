import { asSource, getJson, rawRequest, sendJson } from './client';

/** Every call the website makes to its own server. A screen imports these and never writes a URL. */

// ---- Booking (public) -------------------------------------------------------------------------

export interface SlotsAnswer {
	taken?: string[];
	full?: boolean;
}

export const getSlots = (chamber: string, date: string): Promise<SlotsAnswer> => getJson<SlotsAnswer>('/api/booking/slots', { params: { chamber, date } });

export interface SavedAppointment {
	serial?: number;
	date?: string;
	time?: string;
}

export const saveAppointment = (url: string, request: Record<string, unknown>): Promise<SavedAppointment> => sendJson<SavedAppointment>('post', url, request);

// ---- Sign-in and sign-up ----------------------------------------------------------------------

export interface PhoneLoginAnswer {
	role?: string;
	phone?: string;
}

export const phoneLogin = (phone: string, code: string): Promise<PhoneLoginAnswer> => sendJson<PhoneLoginAnswer>('post', '/api/auth/phone-login', { phone, code });

export const phoneCheck = (phone: string): Promise<{ exists?: boolean }> => sendJson('post', '/api/auth/phone-check', { phone });

export const phoneSignup = (body: { phone: string; name: string; code: string }): Promise<{ phone?: string }> => sendJson('post', '/api/auth/phone-signup', body);


// ---- Dashboard --------------------------------------------------------------------------------

export const saveCompounders = (compounders: unknown): Promise<unknown> => sendJson('put', '/api/admin/compounders', { compounders });

// ---- Assistant chat ---------------------------------------------------------------------------

const CHAT_TIMEOUT_MS = 90_000;

export const askAssistant = (endpoint: string, messages: unknown): Promise<{ reply?: string }> =>
	sendJson('post', endpoint, { messages }, { ...asSource('site-chat'), timeout: CHAT_TIMEOUT_MS });

// ---- Uploads ----------------------------------------------------------------------------------

export interface UploadedImage {
	src: string;
	width: number;
	height: number;
}

const UPLOAD_TIMEOUT_MS = 60_000;

/** Sends a picture to the website. Gives the stored picture, or the sentence to show when it failed. */
export async function uploadImage(file: File): Promise<UploadedImage | string> {
	const body = new FormData();
	body.append('file', file);
	const answer = await rawRequest('post', '/api/admin/upload', body, { timeout: UPLOAD_TIMEOUT_MS });
	const { src, width, error } = answer.data as { src?: unknown; width?: unknown; error?: unknown };
	if (answer.ok && typeof src === 'string' && src) return { src, width: typeof width === 'number' ? width : 0, height: typeof answer.data.height === 'number' ? answer.data.height : 0 };
	if (answer.status === 0) return 'Could not reach the server.';
	return typeof error === 'string' ? error : 'Upload failed.';
}
