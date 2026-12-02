import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { BLOG_POSTS, type BlogPost } from '../blog/content';
import { BOOK_APPOINTMENT_SCHEDULE } from '../book-appointment/content';
import { CASE_STUDIES_PAGE, type CaseStudy } from '../case-studies/content';
import { CONTACT_HOURS, CONTACT_LOCATION, CONTACT_SOCIALS, CONTACT_SUPPORT } from '../contact/content';
import { EXPERTISE_PAGE_CARDS, type ExpertiseCard } from '../expertise/content';
import { FAQ_PAGE_ITEMS, type FaqItem } from '../faq/content';
import { ALL_FEE_PLANS, type FeePlan } from '../fees/content';
import { CHAMBERS, ONLINE_CONSULTATION_FEE, ONLINE_SCHEDULE, type Chamber, type WeeklySchedule } from '../chambers/content';
import { FOOTER_SOCIALS } from '../footer/content';
import { PATIENT_REVIEWS, type PatientReview } from '../reviews/content';
import { VIDEOS, type VideoItem } from '../videos/content';
import { SERVICES_PAGE_CARDS, type ServicesPageCard } from '../services-page/content';
import { ABOUT_PAGE_SEED, type AboutPage } from '../about/page';
import { DEFAULT_LOCALE, type Locale } from '../i18n/locale';
import { ABOUT_PAGE_BN } from '../i18n/bn/about-page';
import { clinicBn, RECORD_TRANSLATIONS } from '../i18n/bn/records';
import { localizeObject, localizeRecords } from '../i18n/localize';
import { dataDir } from './paths';

/**
 * Website content lives in data/*.json (or CONTENT_DATA_DIR). The dashboard writes those files, the website
 * reads them when a page is rendered, and when no file exists the built-in content is used.
 * Private collections (patients, appointments) are git-ignored and only ever read by the dashboard.
 */

export type Visibility = 'public' | 'private';

export interface CollectionInfo {
	name: string;
	label: string;
	file: string;
	visibility: Visibility;
}

const info = (name: string, label: string, visibility: Visibility): CollectionInfo => ({
	name,
	label,
	file: `${name}.json`,
	visibility,
});

export const COLLECTIONS: readonly CollectionInfo[] = [
	info('blog', 'Blog posts', 'public'),
	info('case-studies', 'Case studies', 'public'),
	info('services', 'Services', 'public'),
	info('expertise', 'Areas of expertise', 'public'),
	info('fees', 'Consultation fees', 'public'),
	info('chambers', 'Chambers', 'public'),
	info('reviews', 'Patient reviews', 'public'),
	info('faq', 'FAQ', 'public'),
	info('videos', 'Health videos', 'public'),
	info('clinic', 'Clinic settings', 'public'),
	info('about', 'About page', 'public'),
	info('appointments', 'Appointments', 'private'),
	info('patients', 'Patients', 'private'),
	info('income', 'Income', 'private'),
	info('payments', 'Patient collections', 'private'),
];

// ---------------------------------------------------------------------------
// Public collections: read from disk when a page is rendered, so a dashboard save shows up at once.
// ---------------------------------------------------------------------------

const cache = new Map<string, { stamp: string; value: unknown }>();

/**
 * The saved copy of a public collection, or undefined when none has been saved (or it is damaged).
 * Only public collections are ever returned: patient and appointment files are never read here.
 * Parsed files are cached until their modification time changes.
 */
export function readSavedCollection(name: string): unknown {
	const info = COLLECTIONS.find((collection) => collection.name === name);
	if (!info || info.visibility !== 'public') return undefined;
	const file = path.join(dataDir(), info.file);
	try {
		const stats = statSync(file);
		const stamp = `${stats.mtimeMs}:${stats.size}`;
		const hit = cache.get(file);
		if (hit?.stamp === stamp) return hit.value;
		const value = JSON.parse(readFileSync(file, 'utf8')) as unknown;
		cache.set(file, { stamp, value });
		return value;
	} catch {
		return undefined;
	}
}

/** Under Vitest this always returns the seed, so tests never depend on local edits. */
export function loadCollection<T>(name: string, seed: T): T {
	if (import.meta.env.MODE === 'test') return seed;
	const saved = readSavedCollection(name);
	return saved === undefined ? seed : (saved as T);
}

/** The built-in items with their built-in Bangla attached as `bn`, the same way the dashboard stores it. */
function withBangla<T extends { id: string }>(items: readonly T[], translations: Record<string, unknown>): T[] {
	return items.map((item) => (translations[item.id] ? { ...item, bn: translations[item.id] } : item));
}

const SEEDED = {
	blog: withBangla(BLOG_POSTS, RECORD_TRANSLATIONS.blog),
	'case-studies': withBangla(CASE_STUDIES_PAGE, RECORD_TRANSLATIONS['case-studies']),
	services: withBangla(SERVICES_PAGE_CARDS, RECORD_TRANSLATIONS.services),
	expertise: withBangla(EXPERTISE_PAGE_CARDS, RECORD_TRANSLATIONS.expertise),
	fees: withBangla(ALL_FEE_PLANS, RECORD_TRANSLATIONS.fees),
	chambers: withBangla(CHAMBERS, RECORD_TRANSLATIONS.chambers),
	reviews: withBangla(PATIENT_REVIEWS, RECORD_TRANSLATIONS.reviews),
	faq: withBangla(FAQ_PAGE_ITEMS, RECORD_TRANSLATIONS.faq),
	videos: withBangla(VIDEOS, RECORD_TRANSLATIONS.videos),
};

/** The built-in content, used until a collection is first saved from the dashboard. */
export const SEEDS: Record<string, unknown> = { ...SEEDED };

/** A saved list in the visitor's language. English is the default, so the dashboard and tests are unaffected. */
const records = <T extends { id: string }>(name: string, seed: readonly T[], locale: Locale): readonly T[] =>
	localizeRecords(loadCollection<readonly T[]>(name, seed), locale);

export const getBlogPosts = (locale: Locale = DEFAULT_LOCALE): readonly BlogPost[] => records('blog', SEEDED.blog, locale);
export const getCaseStudies = (locale: Locale = DEFAULT_LOCALE): readonly CaseStudy[] => records('case-studies', SEEDED['case-studies'], locale);
export const getServices = (locale: Locale = DEFAULT_LOCALE): readonly ServicesPageCard[] => records('services', SEEDED.services, locale);
export const getExpertise = (locale: Locale = DEFAULT_LOCALE): readonly ExpertiseCard[] => records('expertise', SEEDED.expertise, locale);
/**
 * The chambers for the public website. The hospital charge is a private agreement between the doctor and the hospital:
 * it is left out here, so it is never part of a page or of the data a page sends to the browser.
 */
export const getChambers = (locale: Locale = DEFAULT_LOCALE): readonly Chamber[] =>
	records('chambers', SEEDED.chambers, locale).map(({ chargeType: _type, hospitalCharge: _charge, ...chamber }) => chamber);
export const getFeePlans = (locale: Locale = DEFAULT_LOCALE): readonly FeePlan[] => records('fees', SEEDED.fees, locale);
export const getReviews = (locale: Locale = DEFAULT_LOCALE): readonly PatientReview[] => records('reviews', SEEDED.reviews, locale);
export const getFaqItems = (locale: Locale = DEFAULT_LOCALE): readonly FaqItem[] => records('faq', SEEDED.faq, locale);
/** The health videos under the Blog list: what the doctor or a compounder saved, or the sample videos. */
export const getVideos = (locale: Locale = DEFAULT_LOCALE): readonly VideoItem[] => records('videos', SEEDED.videos, locale);

type TranslatedCollection = 'blog' | 'services' | 'case-studies' | 'expertise';

/** The body fields that hold an item's long text; if none has Bangla, the page is shown in English with a notice. */
const LONG_TEXT_FIELDS = ['sections', 'paragraphs', 'includes', 'closing'];

/** True when the saved Bangla of an item covers its long text (not just the title and the introduction). */
export function hasBanglaBody(name: TranslatedCollection, id: string): boolean {
	const list = loadCollection<readonly { id: string; bn?: Record<string, unknown> }[]>(name, SEEDED[name] as never);
	const bn = list.find((item) => item.id === id)?.bn;
	return !!bn && LONG_TEXT_FIELDS.some((field) => Array.isArray(bn[field]) && (bn[field] as unknown[]).length > 0);
}

/** The booking dropdown lists the services of the Services page, the same ones the home page carousel shows (in English: that is what is saved). */
export const getServiceOptions = (): string[] => getServices().map((service) => service.title);

/** The same dropdown for a visitor: the saved English name as the value, the visitor's language as the label. */
export const getServiceChoices = (locale: Locale = DEFAULT_LOCALE): { value: string; label: string }[] => {
	const english = getServices();
	const shown = getServices(locale);
	return english.map((service, index) => ({ value: service.title, label: shown[index]?.title ?? service.title }));
};

export type Social = { id: string; label: string; href: string };

/** The online video consultation: its fee and the hours it can be booked. */
export type OnlineConsultation = WeeklySchedule & { fee: string };

export type ClinicSettings = {
	email: string;
	phone: string;
	/** One line per row. */
	location: string[];
	hours: { days: string; hours: string }[];
	schedule: { week: string; place: string; timing: string }[];
	contactSocials: Social[];
	footerSocials: Social[];
	/** Missing in settings saved before this existed: the built-in fee and hours apply. */
	online?: OnlineConsultation;
	/** Bangla text for the fields above (written in the dashboard). */
	bn?: unknown;
};

const CLINIC_SEED: ClinicSettings = {
	email: CONTACT_SUPPORT.email.value,
	phone: CONTACT_SUPPORT.phone.value,
	location: [...CONTACT_LOCATION.lines],
	hours: CONTACT_HOURS.entries.map((entry) => ({ ...entry })),
	schedule: BOOK_APPOINTMENT_SCHEDULE.rows.map((row) => ({ ...row })),
	contactSocials: CONTACT_SOCIALS.map((social) => ({ ...social })),
	footerSocials: FOOTER_SOCIALS.map((social) => ({ ...social })),
	online: { fee: ONLINE_CONSULTATION_FEE, ...ONLINE_SCHEDULE },
	bn: clinicBn,
};

SEEDS.clinic = CLINIC_SEED;

const ABOUT_SEED: AboutPage = { ...ABOUT_PAGE_SEED, bn: ABOUT_PAGE_BN };
SEEDS.about = ABOUT_SEED;

/** The About page in the visitor's language: what the doctor saved, or the page as it was written. */
export const getAbout = (locale: Locale = DEFAULT_LOCALE): AboutPage => localizeObject(loadCollection('about', ABOUT_SEED), locale);

export const getClinic = (locale: Locale = DEFAULT_LOCALE): ClinicSettings =>
	localizeObject(loadCollection('clinic', CLINIC_SEED), locale);

/** The saved online fee and hours, or the built-in ones for settings saved before they existed. */
export function onlineOf(clinic: ClinicSettings): OnlineConsultation {
	return clinic.online ?? { fee: ONLINE_CONSULTATION_FEE, ...ONLINE_SCHEDULE };
}

export function getOnlineConsultation(locale: Locale = DEFAULT_LOCALE): { fee: string; schedule: WeeklySchedule } {
	const { fee, ...schedule } = onlineOf(getClinic(locale));
	return { fee, schedule };
}

export const emailHref = (email: string): string => `mailto:${email}`;
export const phoneHref = (phone: string): string => `tel:${phone.replace(/[^+\d]/g, '')}`;

// ---------------------------------------------------------------------------
// Private records (patients, appointments): shapes only. Reading and writing them happens
// in ./private.ts, on the server, so this file stays safe to bundle.
// ---------------------------------------------------------------------------

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
	id: string;
	patient: string;
	service: string;
	/** YYYY-MM-DD, clinic time zone. */
	date: string;
	time: string;
	status: AppointmentStatus;
	phone: string;
	email: string;
	note: string;
	source: 'website' | 'dashboard';
	createdAt: string;
	/** The chamber (or "online") the appointment is in. Set when a time was booked from the chamber's appointment times. */
	chamberId?: string;
	/** The serial number of the appointment on its day (1 for the first), worked out from its time. */
	serial?: number;
}

/** How the patient is seen: in a chamber (offline) or by video (online). */
export type VisitType = 'offline' | 'online';

/** Older records have no type; they were all seen in a chamber. */
export const visitTypeOf = (patient: { visitType?: unknown }): VisitType => (patient.visitType === 'online' ? 'online' : 'offline');

/** One line of the income book: what a chamber (or the online clinic) earned from the patients seen on one day. */
export interface IncomeEntry {
	id: string;
	/** YYYY-MM-DD, clinic time zone. */
	date: string;
	/** A chamber id, or "online". */
	source: string;
	/** The place's name when the entry was saved, so it can still be named after the chamber is removed. */
	sourceName: string;
	/** Patients seen that day. */
	consultations: number;
	/** Money received that day. */
	income: number;
	note: string;
}

/**
 * One payment a compounder collected from a patient. The hospital charge is taken off when it is saved: the rule is kept
 * with the payment, so changing the hospital's charge later does not change an older payment.
 */
export interface PaymentEntry {
	id: string;
	/** YYYY-MM-DD, clinic time zone: the day the patient paid. */
	date: string;
	/** The chamber id of the hospital. */
	source: string;
	/** The hospital's name when the payment was saved. */
	hospital: string;
	patientName: string;
	patientPhone: string;
	/** What the patient paid. */
	amount: number;
	chargeType: 'none' | 'fixed' | 'percent';
	chargeValue: number;
	/** What the hospital takes. */
	charge: number;
	/** What is left after the charge. */
	net: number;
	/** "admin" when the doctor recorded it. */
	compounderId: string;
	compounderName: string;
	note: string;
	createdAt: number;
}

export interface Patient {
	id: string;
	name: string;
	age: number;
	gender: 'Male' | 'Female' | 'Other';
	phone: string;
	email: string;
	condition: string;
	/** Missing on records saved before this existed: read it with visitTypeOf. */
	visitType?: VisitType;
	notes: string;
	visits: number;
	/** YYYY-MM-DD or empty. */
	lastVisit: string;
}
