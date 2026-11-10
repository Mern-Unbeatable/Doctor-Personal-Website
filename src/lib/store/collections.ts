import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { BLOG_POSTS, type BlogPost } from '../blog/content';
import { BOOK_APPOINTMENT_SCHEDULE } from '../book-appointment/content';
import { CASE_STUDIES_PAGE, type CaseStudy } from '../case-studies/content';
import { CONTACT_HOURS, CONTACT_LOCATION, CONTACT_SOCIALS, CONTACT_SUPPORT } from '../contact/content';
import { EXPERTISE_PAGE_CARDS, type ExpertiseCard } from '../expertise/content';
import { FAQ_PAGE_ITEMS, type FaqItem } from '../faq/content';
import { FEE_PLANS, type FeePlan } from '../fees/content';
import { FOOTER_SOCIALS } from '../footer/content';
import { PATIENT_REVIEWS, type PatientReview } from '../reviews/content';
import { SERVICES_CARDS } from '../services/content';
import { SERVICES_PAGE_CARDS, type ServicesPageCard } from '../services-page/content';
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
	info('featured-services', 'Home services', 'public'),
	info('expertise', 'Areas of expertise', 'public'),
	info('fees', 'Consultation fees', 'public'),
	info('reviews', 'Patient reviews', 'public'),
	info('faq', 'FAQ', 'public'),
	info('clinic', 'Clinic settings', 'public'),
	info('appointments', 'Appointments', 'private'),
	info('patients', 'Patients', 'private'),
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

/** The built-in content, used until a collection is first saved from the dashboard. */
export const SEEDS: Record<string, unknown> = {
	blog: BLOG_POSTS,
	'case-studies': CASE_STUDIES_PAGE,
	services: SERVICES_PAGE_CARDS,
	'featured-services': SERVICES_CARDS,
	expertise: EXPERTISE_PAGE_CARDS,
	fees: FEE_PLANS,
	reviews: PATIENT_REVIEWS,
	faq: FAQ_PAGE_ITEMS,
};

export const getBlogPosts = (): readonly BlogPost[] => loadCollection('blog', BLOG_POSTS);
export const getCaseStudies = (): readonly CaseStudy[] => loadCollection('case-studies', CASE_STUDIES_PAGE);
export const getServices = (): readonly ServicesPageCard[] => loadCollection('services', SERVICES_PAGE_CARDS);
export const getExpertise = (): readonly ExpertiseCard[] => loadCollection('expertise', EXPERTISE_PAGE_CARDS);
export const getFeePlans = (): readonly FeePlan[] => loadCollection('fees', FEE_PLANS);
export const getReviews = (): readonly PatientReview[] => loadCollection('reviews', PATIENT_REVIEWS);
export const getFaqItems = (): readonly FaqItem[] => loadCollection('faq', FAQ_PAGE_ITEMS);

export type FeaturedService = {
	id: string;
	title: string;
	href: string;
	image: { src: string; alt: string; width: number; height: number };
};

export const getFeaturedServices = (): readonly FeaturedService[] =>
	loadCollection<readonly FeaturedService[]>('featured-services', SERVICES_CARDS);

/** The booking dropdown lists the same services the home page features. */
export const getServiceOptions = (): string[] => getFeaturedServices().map((service) => service.title);

export type Social = { id: string; label: string; href: string };

export type ClinicSettings = {
	email: string;
	phone: string;
	/** One line per row. */
	location: string[];
	hours: { days: string; hours: string }[];
	schedule: { week: string; place: string; timing: string }[];
	contactSocials: Social[];
	footerSocials: Social[];
};

const CLINIC_SEED: ClinicSettings = {
	email: CONTACT_SUPPORT.email.value,
	phone: CONTACT_SUPPORT.phone.value,
	location: [...CONTACT_LOCATION.lines],
	hours: CONTACT_HOURS.entries.map((entry) => ({ ...entry })),
	schedule: BOOK_APPOINTMENT_SCHEDULE.rows.map((row) => ({ ...row })),
	contactSocials: CONTACT_SOCIALS.map((social) => ({ ...social })),
	footerSocials: FOOTER_SOCIALS.map((social) => ({ ...social })),
};

SEEDS.clinic = CLINIC_SEED;

export const getClinic = (): ClinicSettings => loadCollection('clinic', CLINIC_SEED);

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
}

export interface Patient {
	id: string;
	name: string;
	age: number;
	gender: 'Male' | 'Female' | 'Other';
	phone: string;
	email: string;
	condition: string;
	notes: string;
	visits: number;
	/** YYYY-MM-DD or empty. */
	lastVisit: string;
}
