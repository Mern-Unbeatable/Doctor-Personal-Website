import { createHttp, isApiError } from './client';
import { getQueryClient } from './query-client';
import type { ChamberDay } from '../chambers/convert';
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
	/** Whether patients may place a call. The messages page turns this on while the doctor is there. */
	availableForCall?: boolean;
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

// ---- Chambers ----------------------------------------------------------------------------------------------------

export type { ChamberDay } from '../chambers/convert';

export interface ChamberRecord {
	id: string;
	doctorId: string;
	name: Bilingual;
	address: Bilingual;
	/** The fee as a number in text ("800"), without a currency sign. */
	offlineFeeText: string;
	openDays: ChamberDay[];
	openDaysText: string;
	/** "HH:mm", 24 hours. */
	opensAt: string;
	closesAt: string;
	opensAtText: string;
	closesAtText: string;
	imageUrl: string | null;
	imageAlt: Bilingual | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
	/** "FIXED" per patient, "PERCENT" for 0 to 100, or "NONE". Only on a signed-in read. */
	hospitalCharge?: string | null;
	/** The same rule in words, for example "Fixed amount for each patient" or "No charge". */
	hospitalChargeText?: string | null;
	/** The fixed amount. 0 when there is no charge. */
	hospitalChargeAmount?: number | null;
}

export interface ChamberList {
	items: ChamberRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** What is sent to add or change a chamber. The picture goes as a file, in the same request (see api.ts). */
export interface ChamberBody {
	name: Bilingual;
	address: Bilingual;
	offlineFeeText: string;
	openDays: ChamberDay[];
	opensAt: string;
	closesAt: string;
}

/** A change. The hospital charge is sent on its own keys; null clears it. `imageUrl: null` removes the picture. */
export type ChamberChanges = Partial<ChamberBody> & {
	hospitalCharge?: string | null;
	hospitalChargeAmount?: number | null;
	imageUrl?: null;
};

// ---- Reviews -----------------------------------------------------------------------------------------------------

export interface ReviewRecord {
	id: string;
	doctorId: string;
	/** What the patient wrote, in both languages. */
	body: Bilingual;
	patientName: string;
	/** "Patient" and the like; the backend may have none. */
	label: Bilingual | null;
	/** A whole number from 1 to 5. */
	rating: number;
	ratingText: string;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

export interface ReviewList {
	items: ReviewRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

export interface ReviewBody {
	body: Bilingual;
	patientName: string;
	label?: Bilingual;
	rating: number;
}

export type ReviewChanges = Partial<ReviewBody>;

// ---- Fees ---------------------------------------------------------------------------------------------------------

export type FeeType = 'OFFLINE' | 'ONLINE';

export interface FeeRecord {
	id: string;
	doctorId: string;
	name: Bilingual;
	type: FeeType;
	/** The price as text without a currency sign ("80"). */
	priceText: string;
	/** "per visit" and the like. */
	perLabel: Bilingual;
	shortDescription: Bilingual | null;
	duration: Bilingual | null;
	/** One plan in each type is highlighted: the backend moves it when another is chosen. */
	highlighted: boolean;
	/** False: only the doctor sees it (the public list leaves it out). */
	showOnWebsite: boolean;
	listHeading: Bilingual | null;
	includedItems: Bilingual[];
	buttonText: Bilingual | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
	/** The chamber of an OFFLINE plan. Not sent by the backend yet: until it is, the plan's English name is the chamber's. */
	chamberId?: string | null;
}

export interface FeeList {
	items: FeeRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** What is sent to add a plan. Name and per-label need both languages (the Bangla may be empty). */
export interface FeeBody {
	name: Bilingual;
	type: FeeType;
	priceText: string;
	perLabel: Bilingual;
	shortDescription?: Bilingual | null;
	duration?: Bilingual | null;
	highlighted?: boolean;
	showOnWebsite?: boolean;
	listHeading?: Bilingual | null;
	includedItems?: Bilingual[];
	buttonText?: Bilingual;
}

export type FeeChanges = Partial<FeeBody>;

// ---- Settings (one record for the clinic) ---------------------------------------------------------------------------

export interface SettingsRecord {
	id: string;
	doctorId: string;
	clinicEmail: string;
	clinicPhone: string;
	addresses: { id: string; line: Bilingual; sortOrder: number }[];
	openingHours: { id: string; daysLabel: Bilingual; hoursLabel: Bilingual; sortOrder: number }[];
	onlineFeeText: string | null;
	onlineOpenDays: string[];
	/** "HH:mm" (24 hours). */
	onlineOpensAt: string;
	onlineClosesAt: string;
	appointmentTimings: { id: string; daysLabel: Bilingual; placeLabel: Bilingual; timingLabel: Bilingual; sortOrder: number }[];
	socialLinks: { id: string; placement: string; network: string; label: Bilingual; url: string; sortOrder: number }[];
	/** Optional doctor profile fields (shown across the site when provided by the backend). */
	doctorName?: Bilingual | null;
	degrees?: Bilingual | null;
	specialty?: Bilingual | null;
	bmdcRegNo?: string | null;
	hasBangla: boolean;
	updatedAt: string;
}

/** What is sent to save the settings: every part is optional on a change; a list sent replaces the whole list. */
export interface SettingsChanges {
	clinicEmail?: string;
	clinicPhone?: string;
	addresses?: { line: Bilingual }[];
	openingHours?: { daysLabel: Bilingual; hoursLabel: Bilingual }[];
	onlineOpenDays?: string[];
	onlineOpensAt?: string;
	onlineClosesAt?: string;
	appointmentTimings?: { daysLabel: Bilingual; placeLabel: Bilingual; timingLabel: Bilingual }[];
	/** Replaces the whole list. `placement` is `CONTACT` or `FOOTER`. `network` is `X`, `FACEBOOK`, `INSTAGRAM`, `YOUTUBE` or `LINKEDIN`. */
	socialLinks?: { placement: string; network: string; label: Bilingual; url: string; sortOrder?: number }[];
	doctorName?: Bilingual | null;
	degrees?: Bilingual | null;
	specialty?: Bilingual | null;
	bmdcRegNo?: string | null;
}

// ---- Services ---------------------------------------------------------------------------------------------------------

/** What the list gives for a service (the detail text comes with the single service). */
export interface ServiceListItem {
	id: string;
	doctorId: string;
	slug: string;
	name: Bilingual;
	imageUrl: string | null;
	imageAlt: string | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

export interface ServiceRecord extends ServiceListItem {
	introduction: Bilingual;
	includedItems: Bilingual[];
	audienceItems: Bilingual[];
	audienceImageUrl: string | null;
	audienceImageAlt: string | null;
	/** The first paragraph, the rest, and all of it (paragraphs are separated by a blank line). */
	consultationApproach: Bilingual;
	consultationApproachSecond: Bilingual;
	consultationApproachFull: Bilingual;
	whyHeading: Bilingual;
	whyItems: Bilingual[];
	whyImageUrl: string | null;
	whyImageAlt: string | null;
}

export interface ServiceList {
	items: ServiceListItem[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** The text of a service. Every text needs both languages (the Bangla may be empty). */
export interface ServiceBody {
	name: Bilingual;
	introduction: Bilingual;
	includedItems: Bilingual[];
	audienceItems: Bilingual[];
	consultationApproach: Bilingual;
	whyHeading: Bilingual;
	whyItems: Bilingual[];
}

export type ServiceChanges = Partial<ServiceBody>;

/** The three pictures of a service (files). A new service needs all three. */
export interface ServicePictures {
	image?: File | null;
	audienceImage?: File | null;
	whyImage?: File | null;
}

// ---- Case studies ----------------------------------------------------------------------------------------------------

export interface CaseStudySectionRecord {
	id: string;
	heading: Bilingual;
	body: Bilingual;
	sortOrder: number;
}

/** What the list gives for a case study. The sections come with the single study. */
export interface CaseStudyListItem {
	id: string;
	doctorId: string;
	slug: string;
	title: Bilingual;
	imageUrl: string | null;
	imageAlt: string | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

export interface CaseStudyRecord extends CaseStudyListItem {
	sections: CaseStudySectionRecord[];
	treatmentHeading: Bilingual;
	treatmentLead: Bilingual;
	treatmentItems: Bilingual[];
	treatmentImageUrl: string | null;
	treatmentImageAlt: string | null;
	closingSections: CaseStudySectionRecord[];
}

export interface CaseStudyList {
	items: CaseStudyListItem[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** One section as it is sent. The page's first paragraph and the rest are one body, split by a blank line. */
export interface CaseStudySectionBody {
	heading: Bilingual;
	body: Bilingual;
}

/** The text of a case study. Pictures go as files beside this. */
export interface CaseStudyBody {
	title: Bilingual;
	imageAlt?: string | null;
	sections: CaseStudySectionBody[];
	treatmentHeading: Bilingual;
	treatmentLead: Bilingual;
	treatmentItems: Bilingual[];
	treatmentImageAlt?: string | null;
	closingSections: CaseStudySectionBody[];
}

export type CaseStudyChanges = Partial<CaseStudyBody>;

export interface CaseStudyPictures {
	image?: File | null;
	treatmentImage?: File | null;
}

// ---- Appointments ------------------------------------------------------------------------------------------------------

export interface AppointmentSlot {
	time: string;
	timeText: string;
	serial: number;
	available: boolean;
}

/** Free times for one chamber on one day. */
export interface AppointmentSlots {
	date: string;
	dateText: string;
	chamberId: string;
	chamberName: Bilingual;
	feeText: string;
	open: boolean;
	slots: AppointmentSlot[];
}

/** One appointment as the list and the single record return it. */
export interface AppointmentRecord {
	id: string;
	doctorId: string;
	patientId: string | null;
	patientName: string;
	phone: string;
	email: string | null;
	serviceId: string;
	homeServiceId: string | null;
	serviceLabel: string;
	chamberId: string;
	chamberName: Bilingual;
	appointmentDate: string;
	appointmentDateText: string;
	appointmentTime: string;
	appointmentTimeText: string;
	serial: number;
	feeText: string;
	status: string;
	source: string;
	notes: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface AppointmentList {
	items: AppointmentRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
	counts: { all: number; pending: number; confirmed: number; completed: number; cancelled: number };
}

/** What is sent to book. `appointmentTime` is the clock the form already has, written as "4:00 PM". */
export interface AppointmentBody {
	patientName: string;
	phone: string;
	email?: string;
	serviceId: string;
	/** A clinic visit sends the chamber. An online video omits it. */
	chamberId?: string;
	appointmentDate: string;
	appointmentTime: string;
	notes?: string;
	status?: string;
}

export type AppointmentChanges = Partial<AppointmentBody>;

/** One patient as the list and the single record return it. Age, condition, last visit and notes can be empty. */
export interface PatientRecord {
	id: string;
	doctorId: string;
	userId: string | null;
	fullName: string;
	age: number | null;
	gender: string;
	phone: string;
	email: string | null;
	mainCondition: string | null;
	consultationType: string;
	visitCount: number;
	lastVisit: string | null;
	lastVisitText: string;
	notes: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface PatientList {
	items: PatientRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** What is sent to add a patient. `lastVisit` is the form's date written as "11/30/2026". */
export interface PatientBody {
	fullName: string;
	age?: number;
	gender: string;
	phone: string;
	email?: string;
	mainCondition?: string;
	consultationType: string;
	visitCount: number;
	lastVisit?: string;
	notes?: string;
}

export type PatientChanges = Partial<PatientBody>;

/** One document, as send and the single record return it. */
export interface PatientDocumentRecord {
	id: string;
	name: string;
	type: string;
	typeText: string;
	fileName: string;
	mimeType: string;
	sizeBytes: number;
	sizeText: string;
	patientId: string;
	uploadedAt: string;
	uploadedAtText: string;
	uploadedByPhone: string;
	viewUrl: string;
	downloadUrl: string;
}

export interface PatientDocumentList {
	items: PatientDocumentRecord[];
	page: number;
	limit: number;
	total: number;
}

/** One row of the recent lists on GET /api/dashboard. The date line is `uploadedAtText`. */
export interface OverviewDocument {
	id: string;
	name: string;
	type: string;
	typeText: string;
	uploadedAtText: string;
	viewUrl: string;
	downloadUrl: string;
}

/** What GET /api/dashboard returns for the signed-in patient. `nextAppointment` is null when none is booked. */
export interface PatientOverview {
	role: string;
	patientName: string;
	phone: string;
	nextAppointment: AppointmentRecord | null;
	prescriptionCount: number;
	documentCount: number;
	unreadNotificationCount: number;
	recentPrescriptions: OverviewDocument[];
	recentDocuments: OverviewDocument[];
}

// ---- About page (one record) ------------------------------------------------------------------------------------------

export interface AboutCard {
	icon: string;
	title: Bilingual;
	text: Bilingual;
}

export interface AboutRecord {
	id: string;
	doctorId: string;
	pageTitle: Bilingual;
	/** Paragraphs are separated by a blank line. */
	introduction: Bilingual;
	imageUrl: string | null;
	imageAlt: string | null;
	educationHeading: Bilingual;
	educationIntro: Bilingual;
	qualifications: Bilingual[];
	educationImageUrl: string | null;
	educationImageAlt: string | null;
	expertiseHeading: Bilingual;
	expertiseIntro: Bilingual;
	expertiseItems: Bilingual[];
	expertiseImageUrl: string | null;
	expertiseImageAlt: string | null;
	whyHeading: Bilingual;
	whyCards: (AboutCard & { id: string; sortOrder: number })[];
	treatmentHeading: Bilingual;
	treatmentBody: Bilingual;
	placesHeading: Bilingual;
	placesIntro: Bilingual;
	onlineCardTitle: Bilingual;
	onlineCardLine: Bilingual;
	onlineImageUrl: string | null;
	onlineImageAlt: string | null;
	hasBangla: boolean;
	createdAt: string;
	updatedAt: string;
}

/** The text of the About page (every text needs both languages; the Bangla may be empty). A list sent replaces the whole list. */
export interface AboutText {
	pageTitle: Bilingual;
	introduction: Bilingual;
	educationHeading: Bilingual;
	educationIntro: Bilingual;
	qualifications: Bilingual[];
	expertiseHeading: Bilingual;
	expertiseIntro: Bilingual;
	expertiseItems: Bilingual[];
	whyHeading: Bilingual;
	whyCards: AboutCard[];
	treatmentHeading: Bilingual;
	treatmentBody: Bilingual;
	placesHeading: Bilingual;
	placesIntro: Bilingual;
	onlineCardTitle: Bilingual;
	onlineCardLine: Bilingual;
}

export type AboutChanges = Partial<AboutText>;

/** The four pictures of the About page (files). */
export interface AboutPictures {
	image?: File | null;
	educationImage?: File | null;
	expertiseImage?: File | null;
	onlineImage?: File | null;
}

// ---- Blog ---------------------------------------------------------------------------------------------------------------

/** What the list gives for a post (the sections come with the single post). */
export interface BlogListItem {
	id: string;
	doctorId: string;
	slug: string;
	/** Two lines: the bold lead, then the rest. */
	title: Bilingual;
	/** "2027-02-10" and the same date as the doctor wrote it. */
	publishedOn: string;
	publishedOnText: string;
	imageUrl: string | null;
	imageAlt: string | null;
	hasBangla: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface BlogTextBlock {
	heading: Bilingual;
	body: Bilingual;
}

/** A list block: shown after text section number `after` (1 = the first). */
export interface BlogListBlock {
	after: number;
	heading: Bilingual;
	body: Bilingual;
	items: Bilingual[];
	closingText: Bilingual | null;
}

export type BlogImageSide = 'Left' | 'Right';

export interface BlogImageBlock extends BlogListBlock {
	imageSide: BlogImageSide;
}

export interface BlogRecord extends BlogListItem {
	introduction: Bilingual;
	textSections: (BlogTextBlock & { id: string; sortOrder: number })[];
	imageSections: (BlogListBlock & { id: string; sortOrder: number; imageUrl: string | null; imageSide: 'LEFT' | 'RIGHT' })[];
	listSections: (BlogListBlock & { id: string; sortOrder: number })[];
}

export interface BlogList {
	items: BlogListItem[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** The text of a post. Every text needs both languages (the Bangla may be empty). */
export interface BlogText {
	title: Bilingual;
	/** "2027-02-10" or "February 10, 2027". */
	publishedOn: string;
	introduction: Bilingual;
}

/**
 * The sections. The backend replaces ALL sections whenever any of the three lists is sent, so they are always sent together,
 * and every image section needs its picture (a file) in the same request, in the same order.
 */
export interface BlogSections {
	textSections: BlogTextBlock[];
	imageSections: BlogImageBlock[];
	listSections: BlogListBlock[];
}

export type BlogChanges = Partial<BlogText>;

/** A picture for each image section, in order (a file the person chose, or the saved picture read again). */
export interface BlogPictures {
	image?: File | null;
	sectionImages?: Blob[];
}

// ---- Health videos ----------------------------------------------------------------------------------------------------

export interface VideoRecord {
	id: string;
	doctorId: string;
	title: Bilingual;
	youtubeUrl: string;
	/** Worked out by the backend from the link. */
	youtubeId: string;
	embedUrl: string;
	/** The picture the doctor uploaded; without one the website shows the picture YouTube has for the video. */
	imageUrl: string | null;
	imageAlt: string | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

export interface VideoList {
	items: VideoRecord[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** What is sent to add a video. The title needs both languages (the Bangla may be empty). */
export interface VideoBody {
	title: Bilingual;
	youtubeUrl: string;
}

export type VideoChanges = Partial<VideoBody>;

// ---- Expertise ---------------------------------------------------------------------------------------------------------

/** What the list gives for an area (the sections come with the single area). */
export interface ExpertiseListItem {
	id: string;
	doctorId: string;
	slug: string;
	title: Bilingual;
	imageUrl: string | null;
	imageAlt: string | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

/** A text section, or an image section (a heading, a lead-in, a list and a picture). */
export interface ExpertiseTextBlock {
	kind: 'TEXT';
	heading: Bilingual;
	body: Bilingual;
}

export interface ExpertiseImageBlock {
	kind: 'IMAGE_LIST';
	heading: Bilingual;
	body: Bilingual;
	items: Bilingual[];
}

export type ExpertiseBlock = ExpertiseTextBlock | ExpertiseImageBlock;

export interface ExpertiseRecord extends ExpertiseListItem {
	introduction: Bilingual;
	closingHeading: Bilingual | null;
	closingText: Bilingual | null;
	sections: ((ExpertiseTextBlock | (ExpertiseImageBlock & { imageUrl: string | null })) & { id: string; sortOrder: number })[];
}

export interface ExpertiseList {
	items: ExpertiseListItem[];
	page: number;
	limit: number;
	total: number;
	showingFrom: number;
	showingTo: number;
}

/** The text of an area. Every text needs both languages (the Bangla may be empty). */
export interface ExpertiseText {
	title: Bilingual;
	introduction: Bilingual;
	closingHeading?: Bilingual;
	closingText?: Bilingual;
}

export type ExpertiseChanges = Partial<ExpertiseText>;

/** The main picture, and a picture for each image section in order (a file the person chose, or the saved picture read again). */
export interface ExpertisePictures {
	image?: File | null;
	sectionImages?: Blob[];
}

/** What POST /api/messages/call returns: a LiveKit room for the existing call screen. */
export interface CallTicket {
	conversationId: string;
	room: string;
	kind: 'audio' | 'video';
	url: string;
	token: string;
}

/** One line in a chat. `mine` is the signed-in person. `createdAtText` is only a written time; the screen formats `createdAt`. A finished call carries `call.mode` and `call.durationSec`. */
export interface ChatLine {
	id: string;
	body: string;
	mine: boolean;
	senderName: string;
	createdAt: string;
	createdAtText: string;
	call?: { mode?: 'audio' | 'video'; kind?: 'audio' | 'video'; durationSec?: number } | null;
}

/** What GET /api/messages returns for a patient: the one chat with the doctor. */
export interface PatientThread {
	conversationId: string;
	doctorName: string;
	availableForCall: boolean;
	messages: ChatLine[];
}

/** One row of the doctor's chat list. */
export interface DoctorChatSummary {
	conversationId: string;
	patientId: string;
	patientName: string;
	phone: string;
	initials: string;
	lastMessage: string;
	lastMessageAt: string;
	lastMessageAtText: string;
}

/** What GET /api/messages/{conversationId} returns for the doctor. */
export interface DoctorChat {
	conversationId: string;
	patientId: string;
	patientName: string;
	phone: string;
	initials: string;
	messages: ChatLine[];
}

/** What POST /api/messages returns after a message is saved. */
export interface SentChat {
	conversationId: string;
	message: ChatLine;
}

/** What GET /api/messages/incoming-call puts in `incoming` when a call is waiting. */
export interface IncomingCall {
	conversationId: string;
	room: string;
	kind: 'audio' | 'video';
	callerName: string;
}

/** POST and PATCH /api/compounders. `chamberId: null` clears the chamber. */
export interface CompounderBody {
	fullName: string;
	phone: string;
	email: string;
	chamberId?: string | null;
}

/** One notification as GET /api/notifications returns it inside `items`. `title` and `body` are both languages. */
export interface NotificationRecord {
	id: string;
	title?: string | Bilingual;
	message?: string | Bilingual;
	body?: string | Bilingual;
	text?: string | Bilingual;
	content?: string;
	type?: string;
	kind?: string;
	read?: boolean;
	isRead?: boolean;
	readAt?: string | null;
	createdAt?: string;
	createdAtText?: string;
	documentId?: string | null;
	documentName?: string | null;
	viewUrl?: string | null;
	patientName?: string | null;
	patientPhone?: string | null;
	phone?: string | null;
	patient?: string | null;
	conversationId?: string | null;
	data?: Record<string, unknown> | null;
}

/** GET /api/notifications. The body is this object, or a one-item array of it. `unreadCount` is the signed-in person's unread total. */
export interface NotificationList {
	items: NotificationRecord[];
	role?: string;
	unreadCount: number;
}

/** One compounder as the backend returns them. */
export interface CompounderRecord {
	id: string;
	fullName: string;
	phone: string;
	countryCode?: string;
	email?: string | null;
	chamberId?: string | null;
	status?: string;
	/** Area switches. Each one is on or off. Clinic Settings is not one of these. */
	permissions?: { area: string; allowed: boolean }[];
	enabledCount?: number;
	areaCount?: number;
	createdAt?: string;
}

/** What GET /api/collections/lookup returns. dateText is only a written date; the form uses date. */
export interface CollectionLookup {
	patientName: string;
	patientPhone: string;
	chamberId: string | null;
	date: string | null;
	dateText: string;
}
