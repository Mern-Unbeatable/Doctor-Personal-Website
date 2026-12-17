import { queryOptions } from '@tanstack/svelte-query';
import { backend, type ExpertiseBlock, type ExpertiseChanges, type ExpertiseList, type ExpertisePictures, type ExpertiseRecord, type ExpertiseText, type VideoBody, type VideoChanges, type VideoList, type VideoRecord, type BlogChanges, type BlogList, type BlogPictures, type BlogRecord, type BlogSections, type BlogText, type AboutChanges, type AboutPictures, type AboutRecord, type AboutText, type ServiceBody, type ServiceChanges, type ServiceList, type ServicePictures, type ServiceRecord, type SettingsChanges, type SettingsRecord, type FeeBody, type FeeChanges, type FeeList, type FeeRecord, type ReviewBody, type ReviewChanges, type ReviewList, type ReviewRecord, type ChamberBody, type ChamberChanges, type ChamberList, type ChamberRecord, type FaqBody, type FaqChanges, type FaqList, type FaqRecord, type CaseStudyBody, type CaseStudyChanges, type CaseStudyList, type CaseStudyPictures, type CaseStudyRecord, type AppointmentBody, type AppointmentChanges, type AppointmentList, type AppointmentRecord, type PatientBody, type PatientChanges, type PatientDocumentList, type PatientDocumentRecord, type PatientList, type PatientRecord, type LoginAnswer, type Profile, type ProfileChanges, type CompounderBody, type CompounderRecord } from './backend';
import { ApiError, asSource, createHttp, getJson, isApiError, rawRequest, sendJson, type RawResponse } from './client';
import { clearSession } from './backend';
import { getQueryClient } from './query-client';
import { authStore, liveToken } from '../state/auth';
import { samePhone } from '../portal/patient';
import type { CallTicket, ChatLine, CollectionLookup, DoctorChat, DoctorChatSummary, IncomingCall, NotificationList, NotificationRecord, PatientOverview, PatientThread, SentChat } from './backend';
import { notificationList, notificationOne } from '../notifications/from-api';
import { financeParams, financeSnapshot, type FinanceQuery, type FinanceSnapshot } from '../finance/finance';
import { PATHS } from './paths';

/**
 * Browser calls for the website's API. Addresses live in ./paths.ts (strings only, no axios and no token), so a public
 * page on the server can use the same paths with fetch and never this file. A screen imports from here and never writes
 * a URL. These functions send the bearer token; do not call them while rendering a public page.
 */

export { PATHS };

/** Every query key, so a screen that saves something knows exactly what to refresh. */
export const queryKeys = {
	slots: (chamber: string, date: string) => ['booking', 'slots', chamber, date] as const,
	compounders: () => ['admin', 'compounders'] as const,
	profile: () => ['backend', 'profile'] as const,
	faqs: (page: number) => ['backend', 'faq', 'list', page] as const,
	chambers: () => ['backend', 'chambers', 'list'] as const,
	chamber: (id: string) => ['backend', 'chambers', 'one', id] as const,
	reviews: () => ['backend', 'reviews', 'list'] as const,
	review: (id: string) => ['backend', 'reviews', 'one', id] as const,
	settings: () => ['backend', 'settings'] as const,
	about: () => ['backend', 'about'] as const,
	faqItem: (id: string) => ['backend', 'faq', 'one', id] as const,
	expertise: () => ['backend', 'expertise', 'list'] as const,
	expertiseItem: (id: string) => ['backend', 'expertise', 'one', id] as const,
	videos: () => ['backend', 'videos', 'list'] as const,
	video: (id: string) => ['backend', 'videos', 'one', id] as const,
	blog: () => ['backend', 'blog', 'list'] as const,
	blogPost: (id: string) => ['backend', 'blog', 'one', id] as const,
	caseStudies: () => ['backend', 'case-studies', 'list'] as const,
	caseStudy: (id: string) => ['backend', 'case-studies', 'one', id] as const,
	appointments: () => ['backend', 'appointments', 'list'] as const,
	appointment: (id: string) => ['backend', 'appointments', 'one', id] as const,
	patients: () => ['backend', 'patients', 'list'] as const,
	patient: (id: string) => ['backend', 'patients', 'one', id] as const,
	patientDocuments: (id: string) => ['backend', 'documents', id] as const,
	services: () => ['backend', 'services', 'list'] as const,
	service: (id: string) => ['backend', 'services', 'one', id] as const,
	fees: () => ['backend', 'fees', 'list'] as const,
	fee: (id: string) => ['backend', 'fees', 'one', id] as const,
	notifications: () => ['backend', 'notifications', 'list'] as const,
} as const;

/** Everything read for the review screens: refreshed after a save. */
export const REVIEW_KEY = ['backend', 'reviews'] as const;

/** Everything read for the fee screens: refreshed after a save (the backend may move the highlight). */
export const FEE_KEY = ['backend', 'fees'] as const;
export const SETTINGS_KEY = ['backend', 'settings'] as const;
export const SERVICE_KEY = ['backend', 'services'] as const;
export const ABOUT_KEY = ['backend', 'about'] as const;
export const EXPERTISE_KEY = ['backend', 'expertise'] as const;
export const VIDEO_KEY = ['backend', 'videos'] as const;
export const BLOG_KEY = ['backend', 'blog'] as const;
export const CASE_STUDY_KEY = ['backend', 'case-studies'] as const;

/** Everything read for the appointment screens: refreshed after a save. */
export const APPOINTMENT_KEY = ['backend', 'appointments'] as const;

/** Everything read for the patient screens: refreshed after a save. */
export const PATIENT_KEY = ['backend', 'patients'] as const;

/** Everything read for the chamber screens: refreshed after a save. */
export const CHAMBER_KEY = ['backend', 'chambers'] as const;

/** Everything read for the FAQ screens: refreshed after a save. */
export const FAQ_KEY = ['backend', 'faq'] as const;

const CHAT_TIMEOUT_MS = 90_000;
const UPLOAD_TIMEOUT_MS = 60_000;

// ---- Booking (public) -----------------------------------------------------------------------------------------------

export interface SlotsAnswer {
	taken?: string[];
	full?: boolean;
	/** The day's appointment times from the slots API. `time` is 24-hour ("10:00"); `timeText` is what the form shows. */
	slots?: { time: string; timeText?: string; available?: boolean }[];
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

// ---- Chambers (the separate backend) --------------------------------------------------------------------------------

export const listChambers = async (): Promise<ChamberList> => (await backend.get<ChamberList>(PATHS.backend.chambers, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getChamber = async (id: string): Promise<ChamberRecord> => (await backend.get<ChamberRecord>(PATHS.backend.chamber(id))).data;

/** The picture is a file: it goes in its own request, field `image`, once the chamber exists. */
async function sendPicture(id: string, picture: File): Promise<ChamberRecord> {
	const body = new FormData();
	body.append('image', picture);
	return (await backend.patch<ChamberRecord>(PATHS.backend.chamber(id), body, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

export async function createChamber(body: ChamberBody, picture?: File | null): Promise<ChamberRecord> {
	const created = (await backend.post<ChamberRecord>(PATHS.backend.chambers, body)).data;
	return picture ? sendPicture(created.id, picture) : created;
}

/** A change: the text as JSON (only what changed), the picture in its own request. `removePicture` sends `{ imageUrl: null }`. */
export async function updateChamber(id: string, changes: ChamberChanges, picture?: File | null, removePicture = false): Promise<ChamberRecord> {
	let saved: ChamberRecord | undefined;
	const json: ChamberChanges = { ...changes, ...(removePicture && !picture ? { imageUrl: null } : {}) };
	if (Object.keys(json).length > 0) saved = (await backend.patch<ChamberRecord>(PATHS.backend.chamber(id), json)).data;
	if (picture) saved = await sendPicture(id, picture);
	return saved ?? (await getChamber(id));
}

export const deleteChamber = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.chamber(id));
};

/** One place up or down in the doctor's order. */
export const moveChamber = async (id: string, direction: 'up' | 'down'): Promise<ChamberRecord> => (await backend.patch<ChamberRecord>(PATHS.backend.chamberMove(id), { direction })).data;

/** The hospital charge of a chamber, kept on this website. Rejects with the field problems (status 422) when it is not valid. */
export const saveChamberCharge = (id: string, charge: { chargeType: string; hospitalCharge: string }): Promise<unknown> => sendJson('put', PATHS.site.chamberCharge(id), charge);

export const removeChamberCharge = (id: string): Promise<unknown> => sendJson('delete', PATHS.site.chamberCharge(id));

// ---- Reviews (the separate backend) ---------------------------------------------------------------------------------

export const listReviews = async (): Promise<ReviewList> => (await backend.get<ReviewList>(PATHS.backend.reviews, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getReview = async (id: string): Promise<ReviewRecord> => (await backend.get<ReviewRecord>(PATHS.backend.review(id))).data;

export const createReview = async (body: ReviewBody): Promise<ReviewRecord> => (await backend.post<ReviewRecord>(PATHS.backend.reviews, body)).data;

export const updateReview = async (id: string, changes: ReviewChanges): Promise<ReviewRecord> => (await backend.patch<ReviewRecord>(PATHS.backend.review(id), changes)).data;

export const deleteReview = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.review(id));
};

// ---- Dashboard ------------------------------------------------------------------------------------------------------

export const saveCompounders = (compounders: unknown): Promise<unknown> => sendJson('put', PATHS.site.compounders, { compounders });

/** Adds one compounder. Body is fullName, phone, email and, when chosen, chamberId. */
export const createCompounder = async (body: CompounderBody): Promise<CompounderRecord> => {
	const data = (await backend.post<CompounderRecord | { item?: CompounderRecord; compounder?: CompounderRecord }>(PATHS.backend.compounders, body)).data;
	if (data && typeof data === 'object' && 'id' in data && typeof data.id === 'string' && data.id) return data;
	const wrapped = data as { item?: CompounderRecord; compounder?: CompounderRecord };
	const found = wrapped.item ?? wrapped.compounder;
	if (found?.id) return found;
	throw new ApiError(0, {}, 'The compounder was not added.');
};

const compounderList = (data: CompounderRecord[] | { items?: CompounderRecord[] }): CompounderRecord[] => {
	if (Array.isArray(data)) return data;
	return Array.isArray(data.items) ? data.items : [];
};

/** The doctor's compounders. */
export const listCompounders = async (): Promise<CompounderRecord[]> => compounderList((await backend.get<CompounderRecord[] | { items?: CompounderRecord[] }>(PATHS.backend.compounders)).data);

/** One compounder, including the area switches when the backend sends them. */
export const getCompounder = async (id: string): Promise<CompounderRecord> => (await backend.get<CompounderRecord>(PATHS.backend.compounder(id))).data;

/** Changes the name, phone, email and chamber. `chamberId: null` clears the chamber. */
export const updateCompounderInfo = async (id: string, body: CompounderBody): Promise<CompounderRecord> => (await backend.patch<CompounderRecord>(PATHS.backend.compounder(id), body)).data;

/** Active or inactive. */
export const updateCompounderStatus = async (id: string, status: 'active' | 'inactive'): Promise<CompounderRecord> =>
	(await backend.patch<CompounderRecord>(PATHS.backend.compounderStatus(id), { status })).data;

/** Saves the 14 area switches. */
export const updateCompounderPermissions = async (id: string, permissions: { area: string; allowed: boolean }[]): Promise<CompounderRecord> =>
	(await backend.patch<CompounderRecord>(PATHS.backend.compounderPermissions(id), { permissions })).data;

// ---- Notifications (the separate backend) ---------------------------------------------------------------------------

/** Everything read for the notification screen and the menu count: refreshed after a read or a delete. */
export const NOTIFICATION_KEY = ['backend', 'notifications'] as const;

/** The signed-in person's notifications. The bearer token is whoever is signed in: the doctor's on the clinic pages, the patient's on the patient dashboard. */
export const listNotifications = async (): Promise<NotificationList> => notificationList((await backend.get(PATHS.backend.notifications)).data);

/** One notification. The bearer token is whoever is signed in. The body is the row, or a one-item array of that row. */
export const getNotification = async (id: string): Promise<NotificationRecord> => notificationOne((await backend.get(PATHS.backend.notification(id))).data);

/** Marks one notification read. PATCH, no body. */
export const markNotificationRead = async (id: string): Promise<void> => {
	await backend.patch(PATHS.backend.notificationRead(id));
};

/** Marks every notification read. POST, no body. */
export const markAllNotificationsRead = async (): Promise<void> => {
	await backend.post(PATHS.backend.notificationsReadAll);
};

/** Removes one notification. DELETE, no body. */
export const deleteNotification = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.notification(id));
};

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

// ---- Fees (the separate backend) ------------------------------------------------------------------------------------

export const listFees = async (): Promise<FeeList> => (await backend.get<FeeList>(PATHS.backend.fees, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getFee = async (id: string): Promise<FeeRecord> => (await backend.get<FeeRecord>(PATHS.backend.fee(id))).data;

export const createFee = async (body: FeeBody): Promise<FeeRecord> => (await backend.post<FeeRecord>(PATHS.backend.fees, body)).data;

export const updateFee = async (id: string, changes: FeeChanges): Promise<FeeRecord> => (await backend.patch<FeeRecord>(PATHS.backend.fee(id), changes)).data;

export const deleteFee = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.fee(id));
};

// ---- Settings (the separate backend) --------------------------------------------------------------------------------

/** The saved settings, or null when none were saved yet (the backend answers 404). A one-item list is the same record. */
const settingsRecord = (data: SettingsRecord | SettingsRecord[] | null | undefined): SettingsRecord => {
	const record = Array.isArray(data) ? data[0] : data;
	if (!record || typeof record.clinicEmail !== 'string') throw new Error('Settings were not returned.');
	return record;
};

/** The saved settings, or null when none were saved yet (the backend answers 404). */
export const getSettings = async (): Promise<SettingsRecord | null> => {
	try {
		const data = (await backend.get<SettingsRecord | SettingsRecord[]>(PATHS.backend.settings)).data;
		const record = Array.isArray(data) ? data[0] : data;
		return record && typeof record.clinicEmail === 'string' ? record : null;
	} catch (error) {
		if (isApiError(error) && error.status === 404) return null;
		throw error;
	}
};

export const createSettings = async (body: SettingsChanges): Promise<SettingsRecord> => settingsRecord((await backend.post<SettingsRecord | SettingsRecord[]>(PATHS.backend.settings, body)).data);

export const updateSettings = async (changes: SettingsChanges): Promise<SettingsRecord> => settingsRecord((await backend.put<SettingsRecord | SettingsRecord[]>(PATHS.backend.settings, changes)).data);

// ---- Services (the separate backend) --------------------------------------------------------------------------------

export const listServices = async (): Promise<ServiceList> => (await backend.get<ServiceList>(PATHS.backend.services, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getService = async (id: string): Promise<ServiceRecord> => (await backend.get<ServiceRecord>(PATHS.backend.service(id))).data;

const PICTURE_FIELDS = ['image', 'audienceImage', 'whyImage'] as const;

/** A new service: the text (each part as JSON) and the three pictures go in one multipart request. */
export async function createService(body: ServiceBody, pictures: ServicePictures): Promise<ServiceRecord> {
	const form = new FormData();
	for (const [key, value] of Object.entries(body)) form.append(key, JSON.stringify(value));
	for (const field of PICTURE_FIELDS) {
		const file = pictures[field];
		if (file) form.append(field, file);
	}
	return (await backend.post<ServiceRecord>(PATHS.backend.services, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** A change: the text as JSON (only what changed), the pictures in their own multipart request. */
export async function updateService(id: string, changes: ServiceChanges, pictures: ServicePictures = {}): Promise<ServiceRecord> {
	let saved: ServiceRecord | undefined;
	if (Object.keys(changes).length > 0) saved = (await backend.patch<ServiceRecord>(PATHS.backend.service(id), changes)).data;
	const files = PICTURE_FIELDS.filter((field) => pictures[field]);
	if (files.length > 0) {
		const form = new FormData();
		for (const field of files) form.append(field, pictures[field]!);
		saved = (await backend.patch<ServiceRecord>(PATHS.backend.service(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	return saved ?? (await getService(id));
}

export const deleteService = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.service(id));
};

// ---- About page (the separate backend) ------------------------------------------------------------------------------

/** The saved About page, or null when none was saved yet (the backend answers 404). */
export const getAboutPage = async (): Promise<AboutRecord | null> => {
	try {
		return (await backend.get<AboutRecord>(PATHS.backend.about)).data;
	} catch (error) {
		if (isApiError(error) && error.status === 404) return null;
		throw error;
	}
};

const ABOUT_PICTURES = ['image', 'educationImage', 'expertiseImage', 'onlineImage'] as const;

/** The first save: the text (each part as JSON) and the pictures go in one multipart request. */
export async function createAboutPage(text: AboutText, pictures: AboutPictures): Promise<AboutRecord> {
	const form = new FormData();
	for (const [key, value] of Object.entries(text)) form.append(key, JSON.stringify(value));
	for (const field of ABOUT_PICTURES) {
		const file = pictures[field];
		if (file) form.append(field, file);
	}
	return (await backend.post<AboutRecord>(PATHS.backend.about, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** A change: the text as JSON (only what changed); pictures in their own multipart request; `removeOnlineImage` clears that picture. */
export async function updateAboutPage(changes: AboutChanges, pictures: AboutPictures = {}, removeOnlineImage = false): Promise<AboutRecord> {
	let saved: AboutRecord | undefined;
	const json: Record<string, unknown> = { ...changes, ...(removeOnlineImage ? { onlineImageUrl: null } : {}) };
	if (Object.keys(json).length > 0) saved = (await backend.put<AboutRecord>(PATHS.backend.about, json)).data;
	const files = ABOUT_PICTURES.filter((field) => pictures[field]);
	if (files.length > 0) {
		const form = new FormData();
		for (const field of files) form.append(field, pictures[field]!);
		saved = (await backend.put<AboutRecord>(PATHS.backend.about, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	if (!saved) saved = (await getAboutPage()) ?? undefined;
	if (!saved) throw new Error('The About page is not saved yet.');
	return saved;
}

// ---- Blog (the separate backend) ------------------------------------------------------------------------------------

export const listBlogPosts = async (): Promise<BlogList> => (await backend.get<BlogList>(PATHS.backend.blog, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getBlogPost = async (id: string): Promise<BlogRecord> => (await backend.get<BlogRecord>(PATHS.backend.blogPost(id))).data;

/** The sections go in a form as JSON, and the image sections' pictures as the field `sectionImage`, once for each, in order. */
function addSections(form: FormData, sections: BlogSections, pictures: Blob[]): void {
	form.append('textSections', JSON.stringify(sections.textSections));
	form.append('imageSections', JSON.stringify(sections.imageSections));
	form.append('listSections', JSON.stringify(sections.listSections));
	pictures.forEach((picture, index) => form.append('sectionImage', picture, `section-${index + 1}.webp`));
}

/** A new post: the text, the main picture, the sections and their pictures go in one multipart request. */
export async function createBlogPost(text: BlogText, sections: BlogSections, pictures: BlogPictures): Promise<BlogRecord> {
	const form = new FormData();
	for (const [key, value] of Object.entries(text)) form.append(key, typeof value === 'string' ? value : JSON.stringify(value));
	if (pictures.image) form.append('image', pictures.image);
	addSections(form, sections, pictures.sectionImages ?? []);
	return (await backend.post<BlogRecord>(PATHS.backend.blog, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/**
 * A change. The text as JSON (only what changed); the main picture in its own multipart request; the sections, when any of them
 * changed, all together with their pictures (the backend replaces every section whenever one list is sent).
 */
export async function updateBlogPost(id: string, changes: BlogChanges, pictures: BlogPictures = {}, sections?: BlogSections): Promise<BlogRecord> {
	let saved: BlogRecord | undefined;
	if (Object.keys(changes).length > 0) saved = (await backend.patch<BlogRecord>(PATHS.backend.blogPost(id), changes)).data;
	if (pictures.image) {
		const form = new FormData();
		form.append('image', pictures.image);
		saved = (await backend.patch<BlogRecord>(PATHS.backend.blogPost(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	if (sections) {
		const form = new FormData();
		addSections(form, sections, pictures.sectionImages ?? []);
		saved = (await backend.patch<BlogRecord>(PATHS.backend.blogPost(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	return saved ?? (await getBlogPost(id));
}

export const deleteBlogPost = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.blogPost(id));
};

// ---- Case studies (the separate backend) -----------------------------------------------------------------------------

export const listCaseStudies = async (): Promise<CaseStudyList> => (await backend.get<CaseStudyList>(PATHS.backend.caseStudies, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getCaseStudy = async (id: string): Promise<CaseStudyRecord> => (await backend.get<CaseStudyRecord>(PATHS.backend.caseStudy(id))).data;

function appendCaseStudy(form: FormData, body: CaseStudyBody, pictures: CaseStudyPictures): void {
	form.append('title', JSON.stringify(body.title));
	if (body.imageAlt) form.append('imageAlt', body.imageAlt);
	if (pictures.image) form.append('image', pictures.image);
	form.append('sections', JSON.stringify(body.sections));
	form.append('treatmentHeading', JSON.stringify(body.treatmentHeading));
	form.append('treatmentLead', JSON.stringify(body.treatmentLead));
	form.append('treatmentItems', JSON.stringify(body.treatmentItems));
	if (pictures.treatmentImage) form.append('treatmentImage', pictures.treatmentImage);
	if (body.treatmentImageAlt) form.append('treatmentImageAlt', body.treatmentImageAlt);
	form.append('closingSections', JSON.stringify(body.closingSections));
}

/** A new study: the text (each part as JSON) and the two pictures go in one multipart request. */
export async function createCaseStudy(body: CaseStudyBody, pictures: CaseStudyPictures): Promise<CaseStudyRecord> {
	const form = new FormData();
	appendCaseStudy(form, body, pictures);
	return (await backend.post<CaseStudyRecord>(PATHS.backend.caseStudies, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** A change: the text as JSON (only what changed); pictures in their own multipart request. */
export async function updateCaseStudy(id: string, changes: CaseStudyChanges, pictures: CaseStudyPictures = {}): Promise<CaseStudyRecord> {
	let saved: CaseStudyRecord | undefined;
	if (Object.keys(changes).length > 0) saved = (await backend.patch<CaseStudyRecord>(PATHS.backend.caseStudy(id), changes)).data;
	if (pictures.image || pictures.treatmentImage) {
		const form = new FormData();
		if (pictures.image) form.append('image', pictures.image);
		if (pictures.treatmentImage) form.append('treatmentImage', pictures.treatmentImage);
		saved = (await backend.patch<CaseStudyRecord>(PATHS.backend.caseStudy(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	return saved ?? (await getCaseStudy(id));
}

export const deleteCaseStudy = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.caseStudy(id));
};

// ---- Appointments (the separate backend) -----------------------------------------------------------------------------

/** Every appointment, newest pages first. The list is filtered here, so no status is sent. */
export async function listAppointments(): Promise<AppointmentList> {
	const first = (await backend.get<AppointmentList>(PATHS.backend.appointments, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;
	const items = [...(first.items ?? [])];
	const total = typeof first.total === 'number' ? first.total : items.length;
	const limit = first.limit || FAQ_PAGE_SIZE;
	for (let page = 2; page <= 10 && items.length < total; page += 1) {
		const next = (await backend.get<AppointmentList>(PATHS.backend.appointments, { params: { page, limit } })).data;
		items.push(...(next.items ?? []));
		if (!next.items?.length) break;
	}
	return { ...first, items };
}

export const getAppointment = async (id: string): Promise<AppointmentRecord> => (await backend.get<AppointmentRecord>(PATHS.backend.appointment(id))).data;

export const createAppointment = async (body: AppointmentBody): Promise<AppointmentRecord> => (await backend.post<AppointmentRecord>(PATHS.backend.appointments, body)).data;

export const updateAppointment = async (id: string, changes: AppointmentChanges): Promise<AppointmentRecord> => (await backend.patch<AppointmentRecord>(PATHS.backend.appointment(id), changes)).data;

export const deleteAppointment = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.appointment(id));
};

// ---- Patients (the separate backend) ---------------------------------------------------------------------------------

/** The patient list. Patient Care sends the Offline/Online card and the search box; other lists ask for every page. */
export async function listPatients(query: { consultationType?: 'OFFLINE' | 'ONLINE'; search?: string; limit?: number } = {}): Promise<PatientList> {
	const params = (page: number, limit: number) => ({
		page,
		limit,
		...(query.consultationType ? { consultationType: query.consultationType } : {}),
		...(query.search ? { search: query.search } : {}),
	});
	const first = (await backend.get<PatientList>(PATHS.backend.patients, { params: params(1, query.limit ?? FAQ_PAGE_SIZE) })).data;
	if (query.limit) return first;
	const items = [...(first.items ?? [])];
	const total = typeof first.total === 'number' ? first.total : items.length;
	const limit = first.limit || FAQ_PAGE_SIZE;
	for (let page = 2; page <= 10 && items.length < total; page += 1) {
		const next = (await backend.get<PatientList>(PATHS.backend.patients, { params: params(page, limit) })).data;
		items.push(...(next.items ?? []));
		if (!next.items?.length) break;
	}
	return { ...first, items };
}

export const getPatient = async (id: string): Promise<PatientRecord> => (await backend.get<PatientRecord>(PATHS.backend.patient(id))).data;

export const createPatient = async (body: PatientBody): Promise<PatientRecord> => (await backend.post<PatientRecord>(PATHS.backend.patients, body)).data;

export const updatePatient = async (id: string, changes: PatientChanges): Promise<PatientRecord> => (await backend.patch<PatientRecord>(PATHS.backend.patient(id), changes)).data;

export const deletePatient = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.patient(id));
};

/** Removes one document. Same shape as the other deletes: DELETE /api/documents/{id}. */
export const deletePatientDocument = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.document(id));
};

interface ConversationHit {
	conversationId?: string;
	phone?: string;
	items?: { conversationId: string; phone: string }[];
}

/** Messages answers are one object, or a list whose first item is that object. The token decides which object. */
export function messageRecord<T>(data: T | T[] | null | undefined): T | null {
	if (Array.isArray(data)) return data[0] ?? null;
	return data ?? null;
}

/** The conversation a call needs. With a phone, the doctor's list; without one, the signed-in patient's own thread. */
export async function findConversation(phone?: string): Promise<{ conversationId: string } | null> {
	const answer = await backend.get<ConversationHit | ConversationHit[]>(PATHS.backend.messages, phone ? { params: { limit: FAQ_PAGE_SIZE } } : undefined);
	const data = messageRecord(answer.data);
	if (!phone) return data?.conversationId ? { conversationId: data.conversationId } : null;
	const found = (data?.items ?? []).find((item) => samePhone(item.phone, phone));
	return found ? { conversationId: found.conversationId } : null;
}

/**
 * Asks for a LiveKit room. A patient who starts the call sends only `{ kind }`.
 * The doctor sends `conversationId` as well. Accepting a call that is already ringing sends that `conversationId` and the same `kind`.
 * The token is used once to join and is not stored.
 */
export async function startMessageCall(body: { kind: 'audio' | 'video'; conversationId?: string }): Promise<CallTicket> {
	const payload = body.conversationId ? { conversationId: body.conversationId, kind: body.kind } : { kind: body.kind };
	const answer = await backend.post<CallTicket | CallTicket[]>(PATHS.backend.messageCall, payload);
	const ticket = messageRecord(answer.data);
	if (!ticket?.url || !ticket.token) throw new Error('The call did not start.');
	// One room per conversation. An audio press can come back labeled video while that room is already open. The button is the kind.
	return { ...ticket, kind: body.kind };
}

/** The call waiting for the signed-in person, if someone has rung them. */
export async function incomingMessageCall(): Promise<IncomingCall | null> {
	const answer = await backend.get<{ incoming: IncomingCall | null } | { incoming: IncomingCall | null }[]>(PATHS.backend.incomingCall);
	const record = messageRecord(answer.data);
	return record?.incoming ?? null;
}

/** The signed-in patient's one chat with the doctor. */
export async function readPatientThread(): Promise<PatientThread> {
	const answer = await backend.get<PatientThread | PatientThread[]>(PATHS.backend.messages);
	const thread = messageRecord(answer.data);
	if (!thread?.conversationId) throw new Error('Empty thread.');
	return { ...thread, messages: thread.messages ?? [] };
}

/** The signed-in patient's overview. The answer is one object, or a list whose first item is that object. */
export async function readPatientOverview(): Promise<PatientOverview> {
	const data = (await backend.get<PatientOverview | PatientOverview[]>(PATHS.backend.dashboard)).data;
	const overview = Array.isArray(data) ? data[0] : data;
	if (!overview) throw new Error('Empty overview.');
	return overview;
}

/** The doctor's chat list. The same GET as the patient's thread. The token picks `{ items }`. */
export async function readDoctorInbox(): Promise<DoctorChatSummary[]> {
	const answer = await backend.get<{ items?: DoctorChatSummary[] } | { items?: DoctorChatSummary[] }[]>(PATHS.backend.messages);
	const record = messageRecord(answer.data);
	return record?.items ?? [];
}

/** One chat, opened by the doctor. */
export async function readConversation(conversationId: string): Promise<DoctorChat> {
	const answer = await backend.get<DoctorChat | DoctorChat[]>(PATHS.backend.message(conversationId));
	const chat = messageRecord(answer.data);
	if (!chat?.conversationId) throw new Error('Empty chat.');
	return { ...chat, messages: chat.messages ?? [] };
}

/** Sends the text in the message box. A patient sends `{ body }`. A doctor also sends the patient's id. The answer is the saved line. */
export async function sendChatMessage(body: string, patientId?: string): Promise<SentChat> {
	const answer = await backend.post<SentChat | SentChat[]>(PATHS.backend.messages, patientId ? { patientId, body } : { body });
	const saved = messageRecord(answer.data);
	if (!saved?.message?.id) throw new Error('The message was not saved.');
	return saved;
}

/** Clear chat. There is no call for deleting a single message. */
export const clearConversation = async (conversationId: string): Promise<void> => {
	await backend.delete(PATHS.backend.message(conversationId));
};

/** A finished call on a chat line. The backend name is `durationSec`. `mode` is audio or video; `kind` is accepted as the same word. */
function callCard(line: ChatLine): { mode: 'audio' | 'video'; durationSec: number } | undefined {
	const call = line.call;
	if (!call || typeof call.durationSec !== 'number' || !Number.isFinite(call.durationSec)) return undefined;
	const mode = call.mode === 'video' || call.kind === 'video' ? 'video' : call.mode === 'audio' || call.kind === 'audio' ? 'audio' : null;
	if (!mode) return undefined;
	return { mode, durationSec: Math.max(0, Math.round(call.durationSec)) };
}

/** A chat line in the shape the message list already uses. `createdAtText` is not a field on the screen. */
export function toChatMessage(line: ChatLine, viewer: 'patient' | 'doctor'): { id: string; from: 'patient' | 'doctor'; text: string; at: number; call?: { mode: 'audio' | 'video'; durationSec: number } } {
	const at = Date.parse(line.createdAt);
	const call = callCard(line);
	return {
		id: line.id,
		from: line.mine ? viewer : viewer === 'patient' ? 'doctor' : 'patient',
		text: line.body,
		at: Number.isNaN(at) ? Date.now() : at,
		...(call ? { call } : {}),
	};
}

/** The name, phone, chamber and date that belong to a phone number, for a new collection. */
export const lookupCollection = async (phone: string): Promise<CollectionLookup> =>
	(await backend.get<CollectionLookup>(PATHS.backend.collectionLookup, { params: { phone } })).data;

type CollectionBody = { date: string; chamberId: string; patientName: string; patientPhone: string; amount: number; note: string };

/** POST /api/collections. The saved response is empty, so only the status is read. */
export async function createCollection(body: CollectionBody): Promise<RawResponse> {
	try {
		const answer = await backend.post(PATHS.backend.collections, body);
		return { ok: true, status: answer.status, data: {} };
	} catch (error) {
		const problem = isApiError(error) ? error : null;
		return { ok: false, status: problem?.status ?? 0, data: { ...(problem?.data ?? {}), error: problem?.message || 'Could not save.' } };
	}
}

/** PATCH /api/collections/{{collectionId}}. The same fields as a new collection. The saved response is empty, so only the status is read. */
export async function updateCollection(id: string, body: CollectionBody): Promise<RawResponse> {
	try {
		const answer = await backend.patch(PATHS.backend.collection(id), body);
		return { ok: true, status: answer.status, data: {} };
	} catch (error) {
		const problem = isApiError(error) ? error : null;
		return { ok: false, status: problem?.status ?? 0, data: { ...(problem?.data ?? {}), error: problem?.message || 'Could not save.' } };
	}
}

/** DELETE /api/collections/{{collectionId}}. The saved response is empty, so only the status is read. */
export async function deleteCollection(id: string): Promise<RawResponse> {
	try {
		const answer = await backend.delete(PATHS.backend.collection(id));
		return { ok: true, status: answer.status, data: {} };
	} catch (error) {
		const problem = isApiError(error) ? error : null;
		return { ok: false, status: problem?.status ?? 0, data: { error: problem?.message || 'Could not delete.' } };
	}
}

/** The finance page: cards, charts, chamber table and collection totals. `period` and `chamberId` are the filters on that page. */
export async function readFinance(query: FinanceQuery = {}): Promise<FinanceSnapshot> {
	const data = (await backend.get<unknown>(PATHS.backend.finance, { params: financeParams(query) })).data;
	const snapshot = financeSnapshot(data);
	if (!snapshot) throw new Error('Finance did not come back.');
	return snapshot;
}

/** A file sent to one patient. `kind` is the label the form already shows, such as "Prescription". */
export async function sendPatientDocument(patientId: string, file: File, name: string, kind: string): Promise<PatientDocumentRecord> {
	return postDocument(file, name, kind, patientId);
}

/** A file the signed-in patient sends. The backend already knows who they are, so no patient id is sent. */
export async function sendOwnDocument(file: File, name: string, kind: string): Promise<PatientDocumentRecord> {
	return postDocument(file, name, kind);
}

async function postDocument(file: File, name: string, kind: string, patientId?: string): Promise<PatientDocumentRecord> {
	const form = new FormData();
	form.append('file', file);
	form.append('name', name);
	form.append('type', kind);
	if (patientId) form.append('patientId', patientId);
	const data = (await backend.post<PatientDocumentRecord | PatientDocumentRecord[]>(PATHS.backend.documents, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	const saved = Array.isArray(data) ? data[0] : data;
	if (!saved?.id) throw new Error('The document was not sent.');
	return saved;
}

/** The documents of one patient. */
export async function listPatientDocuments(patientId: string): Promise<PatientDocumentRecord[]> {
	return documentPages({ patientId });
}

/** The signed-in patient's own documents. */
export async function listOwnDocuments(): Promise<PatientDocumentRecord[]> {
	return documentPages({});
}

async function documentPages(params: { patientId?: string }): Promise<PatientDocumentRecord[]> {
	const first = (await backend.get<PatientDocumentList>(PATHS.backend.documents, { params: { ...params, page: 1, limit: FAQ_PAGE_SIZE } })).data;
	const items = [...(first.items ?? [])];
	const total = typeof first.total === 'number' ? first.total : items.length;
	const limit = first.limit || FAQ_PAGE_SIZE;
	for (let page = 2; page <= 10 && items.length < total; page += 1) {
		const next = (await backend.get<PatientDocumentList>(PATHS.backend.documents, { params: { ...params, page, limit } })).data;
		items.push(...(next.items ?? []));
		if (!next.items?.length) break;
	}
	return items;
}

/** The file itself, for the existing View button. */
export async function readPatientDocumentFile(id: string): Promise<Blob> {
	return (await backend.get<Blob>(PATHS.backend.documentFile(id), { responseType: 'blob', timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** The file for the existing Download button. */
export async function readPatientDocumentDownload(id: string): Promise<Blob> {
	return (await backend.get<Blob>(PATHS.backend.documentDownload(id), { responseType: 'blob', timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** A picture that is already saved, read again (the backend needs every picture of the blog sections each time the sections are sent). No token goes along: the pictures are public, and a plain request needs no CORS preflight. */
const pictureFiles = createHttp({ withCredentials: false, sourceHeader: false });
export const readSavedPicture = async (url: string): Promise<Blob> => (await pictureFiles.get<Blob>(url, { responseType: 'blob', timeout: UPLOAD_TIMEOUT_MS })).data;

// ---- Health videos (the separate backend) ---------------------------------------------------------------------------

export const listVideos = async (): Promise<VideoList> => (await backend.get<VideoList>(PATHS.backend.videos, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getVideo = async (id: string): Promise<VideoRecord> => (await backend.get<VideoRecord>(PATHS.backend.video(id))).data;

/** A new video: the title (as JSON), the YouTube link and, if there is one, the picture go in one multipart request. */
export async function createVideo(body: VideoBody, picture?: File | null): Promise<VideoRecord> {
	const form = new FormData();
	form.append('title', JSON.stringify(body.title));
	form.append('youtubeUrl', body.youtubeUrl);
	if (picture) form.append('image', picture);
	return (await backend.post<VideoRecord>(PATHS.backend.videos, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/** A change: the text as JSON (only what changed), the picture in its own multipart request; `removePicture` clears it. */
export async function updateVideo(id: string, changes: VideoChanges, picture?: File | null, removePicture = false): Promise<VideoRecord> {
	let saved: VideoRecord | undefined;
	const json: Record<string, unknown> = { ...changes, ...(removePicture && !picture ? { imageUrl: null } : {}) };
	if (Object.keys(json).length > 0) saved = (await backend.patch<VideoRecord>(PATHS.backend.video(id), json)).data;
	if (picture) {
		const form = new FormData();
		form.append('image', picture);
		saved = (await backend.patch<VideoRecord>(PATHS.backend.video(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	return saved ?? (await getVideo(id));
}

export const moveVideo = async (id: string, direction: 'up' | 'down'): Promise<VideoRecord> => (await backend.patch<VideoRecord>(PATHS.backend.videoMove(id), { direction })).data;

export const deleteVideo = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.video(id));
};

// ---- Expertise (the separate backend) -------------------------------------------------------------------------------

export const listExpertise = async (): Promise<ExpertiseList> => (await backend.get<ExpertiseList>(PATHS.backend.expertise, { params: { page: 1, limit: FAQ_PAGE_SIZE } })).data;

export const getExpertiseItem = async (id: string): Promise<ExpertiseRecord> => (await backend.get<ExpertiseRecord>(PATHS.backend.expertiseItem(id))).data;

/** The sections go as JSON, and the image sections' pictures as the field `sectionImage`, once for each, in order. */
function addExpertiseSections(form: FormData, sections: ExpertiseBlock[], pictures: Blob[]): void {
	form.append('sections', JSON.stringify(sections));
	pictures.forEach((picture, index) => form.append('sectionImage', picture, `section-${index + 1}.webp`));
}

/** A new area: the text, the main picture, the sections and their pictures go in one multipart request. */
export async function createExpertise(text: ExpertiseText, sections: ExpertiseBlock[], pictures: ExpertisePictures): Promise<ExpertiseRecord> {
	const form = new FormData();
	for (const [key, value] of Object.entries(text)) form.append(key, JSON.stringify(value));
	if (pictures.image) form.append('image', pictures.image);
	addExpertiseSections(form, sections, pictures.sectionImages ?? []);
	return (await backend.post<ExpertiseRecord>(PATHS.backend.expertise, form, { timeout: UPLOAD_TIMEOUT_MS })).data;
}

/**
 * A change. The text as JSON (only what changed); the main picture in its own multipart request; the sections, when they changed,
 * all together with their pictures (the backend needs a picture for every image section each time the sections are sent).
 */
export async function updateExpertise(id: string, changes: ExpertiseChanges, pictures: ExpertisePictures = {}, sections?: ExpertiseBlock[]): Promise<ExpertiseRecord> {
	let saved: ExpertiseRecord | undefined;
	if (Object.keys(changes).length > 0) saved = (await backend.patch<ExpertiseRecord>(PATHS.backend.expertiseItem(id), changes)).data;
	if (pictures.image) {
		const form = new FormData();
		form.append('image', pictures.image);
		saved = (await backend.patch<ExpertiseRecord>(PATHS.backend.expertiseItem(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	if (sections) {
		const form = new FormData();
		addExpertiseSections(form, sections, pictures.sectionImages ?? []);
		saved = (await backend.patch<ExpertiseRecord>(PATHS.backend.expertiseItem(id), form, { timeout: UPLOAD_TIMEOUT_MS })).data;
	}
	return saved ?? (await getExpertiseItem(id));
}

export const deleteExpertise = async (id: string): Promise<void> => {
	await backend.delete(PATHS.backend.expertiseItem(id));
};
