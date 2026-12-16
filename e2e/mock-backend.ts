import { WEBSITE_SETTINGS_RECORD } from '../src/lib/settings/sample';
import type { AboutRecord, BlogRecord, ExpertiseRecord, ServiceRecord, SettingsRecord, VideoRecord } from '../src/lib/api/backend';
import { SAMPLE_EXPERTISE_RECORDS } from '../src/lib/expertise/sample';
import { SAMPLE_VIDEO_RECORDS } from '../src/lib/videos/sample';
import { parseYoutubeId } from '../src/lib/videos/content';
import { SAMPLE_BLOG_RECORDS } from '../src/lib/blog/sample';
import { SAMPLE_ABOUT_RECORD } from '../src/lib/about/sample';
import { SAMPLE_SERVICE_RECORDS } from '../src/lib/services-page/sample';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

/**
 * A small stand-in for the separate backend's FAQ API, so the tests never touch the real backend or its data. It answers the
 * same way (the same paths, the same shapes, the same refusals) for what the website uses:
 *   GET /api/faq (public, paged), GET /api/faq/:id, POST /api/faq, PATCH /api/faq/:id, DELETE /api/faq/:id (these need a token).
* The chambers (the same two the website used to ship with) answer too: GET (public), POST, PATCH (JSON, or a file in the field `image`),
 * PATCH .../move and DELETE.
 * The patient's own profile (GET and PATCH /api/auth/profile) and POST /api/auth/logout are there too, for the patient dashboard.
 * Test controls: POST /__reset (the three sample questions; ?empty=1 for none; the profiles are per token and need no reset) and
 * GET /__state (what is stored now).
 */

export const MOCK_BACKEND_PORT = 4455;
export const MOCK_BACKEND_URL = `http://localhost:${MOCK_BACKEND_PORT}`;
/** A token the mock refuses to let write (the backend says the person may not change the FAQ). */
export const FORBIDDEN_TOKEN = 'e2e-forbidden-token';

interface Bilingual {
	en: string;
	bn: string;
}

interface Faq {
	id: string;
	doctorId: string;
	question: Bilingual;
	answer: Bilingual;
	sortOrder: number;
	onHomePage: boolean;
	createdAt: string;
	updatedAt: string;
}

const NOW = '2026-12-06T00:00:00.000Z';
const sample = (n: number, en: string, bn: string, answerEn: string, answerBn: string, onHomePage: boolean): Faq => ({
	id: `faq-${n}`,
	doctorId: 'doctor-1',
	question: { en, bn },
	answer: { en: answerEn, bn: answerBn },
	sortOrder: n - 1,
	onHomePage,
	createdAt: NOW,
	updatedAt: NOW,
});

const seed = (): Faq[] => [
	sample(1, 'How do I book an appointment?', 'অ্যাপয়েন্টমেন্ট কীভাবে বুক করব?', 'Use the contact form or call the clinic.', 'যোগাযোগ ফর্ম ব্যবহার করুন বা ক্লিনিকে ফোন করুন।', true),
	sample(2, 'Do I need an appointment before visiting?', 'আসার আগে কি অ্যাপয়েন্টমেন্ট লাগবে?', 'Yes, it keeps the waiting short.', 'হ্যাঁ, এতে অপেক্ষা কম হয়।', true),
	sample(3, 'Are online consultations available?', 'অনলাইন পরামর্শ কি পাওয়া যায়?', 'Yes, by video.', 'হ্যাঁ, ভিডিওতে।', false),
];

let items: Faq[] = seed();
let counter = 100;

interface Note {
	id: string;
	type: string;
	read: boolean;
	createdAt: string;
	message?: string;
	documentId?: string;
	documentName?: string;
	patientPhone?: string;
}
const seedNotes = (): Note[] => [
	{ id: 'ntf-sample-lab', type: 'document-uploaded', read: true, createdAt: '2026-10-18T09:30:00.000Z', documentId: 'doc-sample-lab', documentName: 'Blood sugar report', patientPhone: '+8801712345678' },
];
let notes: Note[] = seedNotes();
/** One copy per patient token, so two tests never mark or delete each other's list. A doctor token uses `notes`. */
const patientNotes = new Map<string, Note[]>();
const patientSeed = (): Note[] => [
	{ id: 'ntf-sample-rx', type: 'prescription-ready', read: false, createdAt: '2026-10-20T09:30:00.000Z', documentId: 'doc-sample-rx', documentName: 'Prescription, October visit', patientPhone: '+8801680092067' },
];
function notesOf(token: string): { items: Note[]; role: string; replace: (next: Note[]) => void } {
	if (token.startsWith('e2e-patient-')) {
		if (!patientNotes.has(token)) patientNotes.set(token, patientSeed().map((item) => ({ ...item })));
		return { items: patientNotes.get(token)!, role: 'PATIENT', replace: (next) => patientNotes.set(token, next) };
	}
	return { items: notes, role: 'CLINIC', replace: (next) => (notes = next) };
}

interface Chamber {
	id: string;
	doctorId: string;
	name: Bilingual;
	address: Bilingual;
	offlineFeeText: string;
	openDays: string[];
	openDaysText: string;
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
}

const DAY_ORDER = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const SHORT = (day: string) => day[0] + day.slice(1, 3).toLowerCase();
const clock = (time: string) => {
	const [h = 0, m = 0] = time.split(':').map(Number);
	return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
/** Fills in the text fields the backend derives from the rest. */
const derive = (c: Chamber): Chamber => ({ ...c, openDaysText: [...c.openDays].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b)).map(SHORT).join(', '), opensAtText: clock(c.opensAt), closesAtText: clock(c.closesAt), hasBangla: Boolean(c.name.bn) });
const chamber = (id: string, n: number, en: string, bn: string, address: string, fee: string, days: string[], from: string, to: string): Chamber =>
	derive({ id, doctorId: 'doctor-1', name: { en, bn }, address: { en: address, bn: address.includes('Market') ? '১২০ মার্কেট স্ট্রিট, সান ফ্রান্সিসকো, ক্যালিফোর্নিয়া' : '৪৫ মিশন রোড, ওকল্যান্ড, ক্যালিফোর্নিয়া' }, offlineFeeText: fee, openDays: days, openDaysText: '', opensAt: from, closesAt: to, opensAtText: '', closesAtText: '', imageUrl: null, imageAlt: null, hasBangla: true, sortOrder: n, createdAt: NOW, updatedAt: NOW });
const seedChambers = (): Chamber[] => [
	chamber('popular-clinic', 0, 'Popular Clinic', 'পপুলার ক্লিনিক', '120 Market Street, San Francisco, CA', '800', ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'], '11:00', '19:00'),
	chamber('city-care', 1, 'City Care Chamber', 'সিটি কেয়ার চেম্বার', '45 Mission Road, Oakland, CA', '1000', ['SUNDAY', 'SATURDAY'], '10:00', '14:00'),
];
let chambers: Chamber[] = seedChambers();
/** One small picture, served for every uploaded chamber photo. */
const PICTURE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

interface Review {
	id: string;
	doctorId: string;
	body: Bilingual;
	patientName: string;
	label: Bilingual | null;
	rating: number;
	ratingText: string;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}
const reviewOf = (id: string, sortOrder: number, en: string, bn: string, patientName: string, rating: number, label: Bilingual | null = { en: 'Patient', bn: 'রোগী' }): Review => ({ id, doctorId: 'doctor-1', body: { en, bn }, patientName, label, rating, ratingText: rating.toFixed(1), hasBangla: true, sortOrder, createdAt: NOW, updatedAt: NOW });
const seedReviews = (): Review[] => [
	reviewOf('michael-r', 0, 'Dr. Thomas took the time to listen and explain my condition clearly. I felt confident and well cared for.', 'ডাঃ থমাস মন দিয়ে শুনেছেন এবং আমার অবস্থা পরিষ্কারভাবে বুঝিয়েছেন। আমি নিশ্চিন্ত বোধ করেছি।', 'Michael R.', 5),
	reviewOf('priya-n', 1, 'The checkup was thorough, and my questions were answered without any rush at all.', 'চেকআপ ছিল খুব যত্নসহকারে, আর আমার প্রশ্নের উত্তর তাড়াহুড়ো ছাড়াই দেওয়া হয়েছে।', 'Priya N.', 5),
	reviewOf('david-m', 2, 'I was worried about my sugar levels, and the plan he gave me was simple and clear.', '', 'David M.', 4),
];
let reviews: Review[] = seedReviews();

interface Fee {
	id: string;
	doctorId: string;
	name: Bilingual;
	type: 'OFFLINE' | 'ONLINE';
	priceText: string;
	perLabel: Bilingual;
	shortDescription: Bilingual | null;
	duration: Bilingual | null;
	highlighted: boolean;
	showOnWebsite: boolean;
	listHeading: Bilingual | null;
	includedItems: Bilingual[];
	buttonText: Bilingual | null;
	hasBangla: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}
const feeOf = (id: string, sortOrder: number, type: 'OFFLINE' | 'ONLINE', en: string, bn: string, price: string, items: string[], extra: Partial<Fee> = {}): Fee => ({
	id,
	doctorId: 'doctor-1',
	name: { en, bn },
	type,
	priceText: price,
	perLabel: type === 'ONLINE' ? { en: 'per session', bn: 'প্রতি সেশন' } : { en: 'per visit', bn: 'প্রতি ভিজিট' },
	shortDescription: null,
	duration: null,
	highlighted: false,
	showOnWebsite: true,
	listHeading: null,
	includedItems: items.map((item) => ({ en: item, bn: '' })),
	buttonText: { en: 'Get Started', bn: 'শুরু করুন' },
	hasBangla: true,
	sortOrder,
	createdAt: NOW,
	updatedAt: NOW,
	...extra,
});
const seedFees = (): Fee[] => [
	feeOf('basic', 0, 'OFFLINE', 'Basic Consultation', 'সাধারণ পরামর্শ', '800', ['General medical consultation', 'Basic health assessment', 'Diagnosis & medical advice', 'Prescription (if required)']),
	feeOf('standard', 1, 'OFFLINE', 'Standard Care Plan', 'স্ট্যান্ডার্ড কেয়ার প্ল্যান', '1000', ['Detailed medical consultation', 'Chronic condition evaluation', 'Personalized treatment plan', 'Lifestyle & preventive guidance'], { highlighted: true, duration: { en: '30 minutes', bn: '' } }),
	feeOf('comprehensive', 2, 'OFFLINE', 'Comprehensive Care', 'সমন্বিত সেবা', '1200', ['In-depth health evaluation', 'Chronic disease management', 'Preventive care planning', 'Follow-up support']),
	feeOf('private-plan', 3, 'OFFLINE', 'Private Plan', '', '1500', ['Only the doctor sees this'], { showOnWebsite: false }),
	feeOf('online-basic', 4, 'ONLINE', 'Online Basic Consultation', 'অনলাইন সাধারণ পরামর্শ', '600', ['Video consultation with the doctor', 'Review of your symptoms', 'Medical advice', 'e-Prescription (if required)']),
	feeOf('online-care', 5, 'ONLINE', 'Online Care Plan', 'অনলাইন কেয়ার প্ল্যান', '800', ['Extended video consultation', 'Chronic condition review', 'Personalized treatment plan', 'Lifestyle & preventive guidance'], { highlighted: true }),
	feeOf('online-comprehensive', 6, 'ONLINE', 'Online Comprehensive Care', 'অনলাইন সমন্বিত সেবা', '1000', ['In-depth video health evaluation', 'Chronic disease management', 'Follow-up consultation support', 'Message support between visits']),
];
let fees: Fee[] = seedFees();

/** The areas of expertise (the website's six samples). A new area goes to the end, like the real backend. */
const seedExpertise = (): ExpertiseRecord[] =>
	structuredClone(SAMPLE_EXPERTISE_RECORDS).map((area) => ({ ...area, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png`, sections: area.sections.map((section) => (section.kind === 'IMAGE_LIST' ? { ...section, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png` } : section)) }));
let expertise: ExpertiseRecord[] = seedExpertise();

/** The message of the first problem with an area's text (or ''). */
function expertiseProblem(body: Record<string, unknown>, creating: boolean): string {
	for (const key of ['title', 'introduction']) if (body[key] !== undefined ? !pairOk(body[key]) : creating) return `${key}.bn is not valid.`;
	for (const key of ['closingHeading', 'closingText']) if (body[key] !== undefined && !pairOk(body[key])) return `${key}.bn is not valid.`;
	if (body.sections !== undefined) {
		if (!Array.isArray(body.sections)) return 'sections is not valid.';
		for (const [index, section] of (body.sections as Record<string, unknown>[]).entries()) {
			if (!['TEXT', 'IMAGE_LIST'].includes(String(section.kind)) || !pairOk(section.heading)) return `sections.${index} is not valid.`;
			// like the real backend: a text section needs its text, an image section's lead-in may be empty
			if (section.kind === 'TEXT' && !pairOk(section.body)) return `sections.${index}.body is not valid.`;
			if (section.kind === 'IMAGE_LIST' && !(Array.isArray(section.items) && section.items.every((item) => pairOk(item)))) return `sections.${index}.items is not valid.`;
		}
	}
	return '';
}

/** Replaces the sections with what was sent; every image section needs its own picture (a file, in order). */
function applyExpertiseSections(target: ExpertiseRecord, sections: Record<string, unknown>[], files: string[]): string {
	if (files.filter((name) => name === 'sectionImage').length !== sections.filter((section) => section.kind === 'IMAGE_LIST').length) return 'sectionImage is not valid.';
	const stamp = Date.now();
	target.sections = sections.map((section, index) => ({ ...(section as unknown as ExpertiseRecord['sections'][number]), id: `s${index}-${stamp}`, sortOrder: index, ...(section.kind === 'IMAGE_LIST' ? { imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png?s${index}=${stamp}` } : {}) })) as ExpertiseRecord['sections'];
	return '';
}

/** The health videos (the website's three samples). A new video goes to the end, like the real backend. */
const seedVideos = (): VideoRecord[] => structuredClone(SAMPLE_VIDEO_RECORDS).map((video) => ({ ...video, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png` }));
let videos: VideoRecord[] = seedVideos();
const youtubeFields = (link: string) => {
	const id = parseYoutubeId(link) ?? '';
	return { youtubeUrl: link, youtubeId: id, embedUrl: `https://www.youtube.com/embed/${id}` };
};

/** The blog posts (the website's six samples; a new post goes first). */
/** The sample pictures are made addresses of the stand-in itself, so the dashboard can read a saved picture again like it does from the real backend. */
const seedBlog = (): BlogRecord[] =>
	structuredClone(SAMPLE_BLOG_RECORDS).map((post) => ({ ...post, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png`, imageSections: post.imageSections.map((section) => ({ ...section, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png` })) }));
let blog: BlogRecord[] = seedBlog();
const blogDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const parseDay = (text: unknown): string => {
	const date = new Date(`${String(text)} UTC`);
	return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

/** The message of the first problem with a post's text (or ''). `creating` needs every part. */
function blogProblem(body: Record<string, unknown>, creating: boolean): string {
	for (const key of ['title', 'introduction']) if (body[key] !== undefined ? !pairOk(body[key]) : creating) return `${key}.bn is not valid.`;
	if (body.publishedOn !== undefined ? !parseDay(body.publishedOn) : creating) return 'publishedOn is not valid.';
	for (const key of ['textSections', 'imageSections', 'listSections']) {
		const list = body[key];
		if (list === undefined) continue;
		if (!Array.isArray(list)) return `${key} is not valid.`;
		for (const [index, section] of (list as Record<string, unknown>[]).entries()) {
			if (!pairOk(section.heading) || !(key === 'textSections' ? pairOk(section.body) : true)) return `${key}.${index} is not valid.`;
			if (key !== 'textSections' && !(Number.isInteger(section.after) && (section.after as number) >= 1)) return `${key}.${index}.after is not valid.`;
		}
	}
	return '';
}

/** Replaces all sections with what was sent (a group that is not sent becomes empty, like the real backend). */
function applySections(target: BlogRecord, body: Record<string, unknown>, files: string[]): string {
	const images = (body.imageSections as Record<string, unknown>[] | undefined) ?? [];
	if (files.filter((name) => name === 'sectionImage').length !== images.length) return 'sectionImage is not valid.';
	const stamp = Date.now();
	target.textSections = ((body.textSections as BlogRecord['textSections'] | undefined) ?? []).map((section, index) => ({ ...section, id: `t${index}-${stamp}`, sortOrder: index }));
	target.imageSections = images.map((section, index) => ({ ...(section as unknown as BlogRecord['imageSections'][number]), id: `i${index}-${stamp}`, sortOrder: index, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png?s${index}=${stamp}`, imageSide: String(section.imageSide).toUpperCase() === 'LEFT' ? 'LEFT' : 'RIGHT' }));
	target.listSections = ((body.listSections as BlogRecord['listSections'] | undefined) ?? []).map((section, index) => ({ ...section, id: `l${index}-${stamp}`, sortOrder: index }));
	return '';
}

/** The About page: one record, or none (before the first save). */
const seedAbout = (): AboutRecord | null => structuredClone(SAMPLE_ABOUT_RECORD);
let about: AboutRecord | null = seedAbout();
const ABOUT_PAIRS = ['pageTitle', 'introduction', 'educationHeading', 'educationIntro', 'expertiseHeading', 'expertiseIntro', 'whyHeading', 'treatmentHeading', 'treatmentBody', 'placesHeading', 'placesIntro', 'onlineCardTitle', 'onlineCardLine'] as const;
const ABOUT_LISTS = ['qualifications', 'expertiseItems'] as const;

/** The message of the first problem with what is sent for the About page, or ''. */
function aboutProblem(body: Record<string, unknown>, creating: boolean): string {
	for (const key of ABOUT_PAIRS) {
		if (body[key] === undefined) {
			if (creating) return `${key} is not valid.`;
			continue;
		}
		const value = body[key] as Bilingual;
		const optional = key === 'onlineCardLine';
		if (!(typeof value === 'object' && value !== null && typeof value.en === 'string' && typeof value.bn === 'string' && (optional || value.en.trim() !== ''))) return `${key} is not valid.`;
	}
	for (const key of ABOUT_LISTS) {
		if (body[key] === undefined) {
			if (creating) return `${key} is not valid.`;
			continue;
		}
		if (!(Array.isArray(body[key]) && (body[key] as unknown[]).length > 0 && (body[key] as unknown[]).every((item) => pairOk(item)))) return `${key} is not valid.`;
	}
	if (body.whyCards !== undefined || creating) {
		const cards = body.whyCards;
		if (!(Array.isArray(cards) && cards.length > 0 && cards.every((card: { icon?: unknown; title?: unknown; text?: unknown }) => text(card?.icon) && pairOk(card?.title) && pairOk(card?.text)))) return 'whyCards is not valid.';
	}
	return '';
}

function applyAbout(target: AboutRecord, body: Record<string, unknown>): void {
	for (const key of [...ABOUT_PAIRS, ...ABOUT_LISTS] as const) if (body[key] !== undefined) (target as unknown as Record<string, unknown>)[key] = body[key];
	if (Array.isArray(body.whyCards)) target.whyCards = (body.whyCards as { icon: string; title: Bilingual; text: Bilingual }[]).map((card, index) => ({ ...card, id: `card-${index}-${Date.now()}`, sortOrder: index }));
	if (body.onlineImageUrl === null) target.onlineImageUrl = null;
	target.hasBangla = [target.pageTitle, target.introduction, ...target.qualifications].some((item) => item.bn.trim() !== '');
	target.updatedAt = new Date().toISOString();
}

/** The services (the website's six samples), with the three pictures a service needs. */
const seedServices = (): ServiceRecord[] => structuredClone(SAMPLE_SERVICE_RECORDS);
let services: ServiceRecord[] = seedServices();
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The parts of a multipart request: the text fields (as sent) and the names of the files. */
async function readMultipart(request: IncomingMessage): Promise<{ fields: Record<string, string>; files: string[] }> {
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(chunk as Buffer);
	const body = Buffer.concat(chunks);
	const boundary = /boundary=(?:"([^"]+)"|([^;]+))/.exec(request.headers['content-type'] ?? '');
	const marker = Buffer.from(`--${boundary?.[1] ?? boundary?.[2] ?? ''}`);
	const fields: Record<string, string> = {};
	const files: string[] = [];
	let at = body.indexOf(marker);
	while (at >= 0) {
		const next = body.indexOf(marker, at + marker.length);
		if (next < 0) break;
		const part = body.subarray(at + marker.length + 2, next - 2);
		const split = part.indexOf('\r\n\r\n');
		const head = part.subarray(0, split).toString('utf8');
		const name = /name="([^"]+)"/.exec(head)?.[1];
		if (name) {
			if (/filename="/.test(head)) files.push(name);
			else fields[name] = part.subarray(split + 4).toString('utf8');
		}
		at = next;
	}
	return { fields, files };
}

const parsed = (value: string | undefined): unknown => {
	try {
		return value === undefined ? undefined : JSON.parse(value);
	} catch {
		return undefined;
	}
};
const itemsOk = (value: unknown): value is Bilingual[] => Array.isArray(value) && value.every((item) => pairOk(item));

/** Puts the sent text into a service and derives the approach parts from the whole approach (the first paragraph, then the rest). */
function applyService(target: ServiceRecord, body: Record<string, unknown>): void {
	for (const key of ['name', 'introduction', 'whyHeading'] as const) if (body[key] !== undefined) target[key] = body[key] as Bilingual;
	for (const key of ['includedItems', 'audienceItems', 'whyItems'] as const) if (body[key] !== undefined) target[key] = body[key] as Bilingual[];
	if (body.consultationApproach !== undefined) {
		const approach = body.consultationApproach as Bilingual;
		const split = (text: string) => {
			const [first = '', ...rest] = text.split(/\r?\n\s*\r?\n/);
			return { first, rest: rest.join('\n\n') };
		};
		target.consultationApproach = { en: split(approach.en).first, bn: split(approach.bn).first };
		target.consultationApproachSecond = { en: split(approach.en).rest, bn: split(approach.bn).rest };
		target.consultationApproachFull = approach;
	}
	target.hasBangla = [target.name, target.introduction, target.consultationApproachFull, ...target.includedItems].some((item) => item.bn.trim() !== '');
	target.updatedAt = new Date().toISOString();
}

/** The problem with a service's text (the message the backend gives), or ''. Needs: name, introduction, includedItems (not empty), approach, heading. */
function serviceProblem(body: Record<string, unknown>, creating: boolean): string {
	const need = (key: string) => creating && body[key] === undefined;
	for (const key of ['name', 'introduction', 'consultationApproach', 'whyHeading']) if (need(key) || (body[key] !== undefined && !pairOk(body[key]))) return `${key}.bn is not valid.`;
	for (const key of ['includedItems', 'audienceItems', 'whyItems']) if ((key === 'includedItems' && need(key)) || (body[key] !== undefined && !itemsOk(body[key]))) return `${key} is not valid.`;
	if (Array.isArray(body.includedItems) && body.includedItems.length === 0) return 'includedItems is not valid.';
	return '';
}

/** The clinic settings: one record, or none (before the first save). The same texts the website used to ship with. */
const seedSettings = (): SettingsRecord | null => structuredClone(WEBSITE_SETTINGS_RECORD);
let settings: SettingsRecord | null = seedSettings();
const DAY_NAMES = new Set(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']);
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const pairOk = (value: unknown): value is Bilingual => typeof value === 'object' && value !== null && typeof (value as Bilingual).en === 'string' && (value as Bilingual).en.trim() !== '' && typeof (value as Bilingual).bn === 'string';

/** Checks what is sent for the settings; the message of the first problem, or '' when it is fine. */
function settingsProblem(body: Record<string, unknown>, creating: boolean): string {
	const need = (key: string) => creating && body[key] === undefined;
	if (need('clinicEmail') || (body.clinicEmail !== undefined && !(typeof body.clinicEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.clinicEmail)))) return 'clinicEmail is not valid.';
	if (need('clinicPhone') || (body.clinicPhone !== undefined && !text(body.clinicPhone))) return 'clinicPhone is not valid.';
	if (need('addresses') || (body.addresses !== undefined && !(Array.isArray(body.addresses) && body.addresses.length > 0 && body.addresses.every((a: { line?: unknown }) => pairOk(a?.line))))) return 'addresses is not valid.';
	if (body.openingHours !== undefined && !(Array.isArray(body.openingHours) && body.openingHours.every((r: { daysLabel?: unknown; hoursLabel?: unknown }) => pairOk(r?.daysLabel) && pairOk(r?.hoursLabel)))) return 'openingHours is not valid.';
	if (body.appointmentTimings !== undefined && !(Array.isArray(body.appointmentTimings) && body.appointmentTimings.every((r: { daysLabel?: unknown; placeLabel?: unknown; timingLabel?: unknown }) => pairOk(r?.daysLabel) && pairOk(r?.placeLabel) && pairOk(r?.timingLabel)))) return 'appointmentTimings is not valid.';
	if (need('onlineOpenDays') || (body.onlineOpenDays !== undefined && !(Array.isArray(body.onlineOpenDays) && body.onlineOpenDays.length > 0 && body.onlineOpenDays.every((d) => DAY_NAMES.has(String(d)))))) return 'onlineOpenDays is not valid.';
	for (const key of ['onlineOpensAt', 'onlineClosesAt']) if (need(key) || (body[key] !== undefined && !TIME.test(String(body[key])))) return `${key} is not valid.`;
	return '';
}

/** Puts the sent parts into the stored record (lists are replaced as a whole and get ids and an order). */
function applySettings(target: SettingsRecord, body: Record<string, unknown>): void {
	const list = <T extends object>(key: string, prefix: string) => (body[key] as T[]).map((item, index) => ({ ...item, id: `${prefix}-${index}-${Date.now()}`, sortOrder: index }));
	if (body.clinicEmail !== undefined) target.clinicEmail = String(body.clinicEmail);
	if (body.clinicPhone !== undefined) target.clinicPhone = String(body.clinicPhone);
	if (body.addresses !== undefined) target.addresses = list('addresses', 'address') as SettingsRecord['addresses'];
	if (body.openingHours !== undefined) target.openingHours = list('openingHours', 'hours') as SettingsRecord['openingHours'];
	if (body.appointmentTimings !== undefined) target.appointmentTimings = list('appointmentTimings', 'timing') as SettingsRecord['appointmentTimings'];
	if (body.onlineOpenDays !== undefined) target.onlineOpenDays = body.onlineOpenDays as string[];
	if (body.onlineOpensAt !== undefined) target.onlineOpensAt = String(body.onlineOpensAt);
	if (body.onlineClosesAt !== undefined) target.onlineClosesAt = String(body.onlineClosesAt);
	target.hasBangla = [...target.addresses.map((a) => a.line.bn), ...target.openingHours.map((r) => r.hoursLabel.bn)].some(Boolean);
	target.updatedAt = new Date().toISOString();
}

const emptyProfile = () => ({ fullName: '', email: '', dateOfBirth: '', gender: '', bloodGroup: '', address: '', emergencyContactName: '', emergencyContactPhone: '', photoUrl: null as string | null });
/** One profile per token, so tests that run side by side (each signs in with its own token) never see each other's details. */
const profiles = new Map<string, ReturnType<typeof emptyProfile>>();
const profileOf = (token: string) => {
	if (!profiles.has(token)) profiles.set(token, emptyProfile());
	return profiles.get(token)!;
};
const tokenOf = (request: IncomingMessage) => /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1] ?? '';
const GENDERS = new Set(['MALE', 'FEMALE', 'OTHER']);
const BLOOD = /^(A|B|AB|O)_(POSITIVE|NEGATIVE)$/;

const send = (response: ServerResponse, status: number, body: unknown) => {
	response.writeHead(status, { 'Content-Type': 'application/json' });
	response.end(JSON.stringify(body));
};

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(chunk as Buffer);
	try {
		return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as Record<string, unknown>;
	} catch {
		return {};
	}
}

const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const bilingual = (value: unknown): value is Bilingual => typeof value === 'object' && value !== null && text((value as Bilingual).en) && text((value as Bilingual).bn);

/** Writes need a token; the forbidden one is refused the way a compounder without permission would be. Returns true when refused. */
function refuseWrite(request: IncomingMessage, response: ServerResponse, readOnly = false): boolean {
	const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
	if (!token) {
		send(response, 401, { message: 'Unauthorized.' });
		return true;
	}
	if (token === FORBIDDEN_TOKEN && !readOnly) {
		send(response, 403, { message: 'You do not have permission to change the FAQ.' });
		return true;
	}
	return false;
}

async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
	const url = new URL(request.url ?? '/', MOCK_BACKEND_URL);
	const method = request.method ?? 'GET';
	if (url.pathname === '/__reset' && method === 'POST') {
		items = url.searchParams.get('empty') ? [] : seed();
		chambers = seedChambers();
		reviews = seedReviews();
		fees = seedFees();
		settings = url.searchParams.get('nosettings') ? null : seedSettings();
		expertise = url.searchParams.get('noexpertise') ? [] : seedExpertise();
		videos = url.searchParams.get('novideos') ? [] : seedVideos();
		blog = url.searchParams.get('noblog') ? [] : seedBlog();
		about = url.searchParams.get('noabout') ? null : seedAbout();
		services = url.searchParams.get('noservices') ? [] : seedServices();
		return send(response, 200, { ok: true });
	}
	if (url.pathname === '/__state') return send(response, 200, { items, chambers, reviews, fees, settings, services, about, blog, videos, expertise });

	if (url.pathname === '/uploads/mock.png') {
		response.writeHead(200, { 'Content-Type': 'image/png', 'Access-Control-Allow-Origin': '*' });
		return void response.end(PICTURE);
	}

	if (url.pathname === '/api/chambers' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const list = [...chambers].sort((a, b) => a.sortOrder - b.sortOrder);
		const slice = list.slice((page - 1) * limit, page * limit);
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/chambers' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		if (!text((body.name as Bilingual | undefined)?.en)) return send(response, 400, { message: 'name.en is not valid.' });
		if (!text((body.name as Bilingual | undefined)?.bn)) return send(response, 400, { message: 'name.bn is not valid.' });
		if (!text((body.address as Bilingual | undefined)?.en)) return send(response, 400, { message: 'address.en is not valid.' });
		counter += 1;
		const created = derive({ ...chamber(`chamber-${counter}`, chambers.length ? Math.max(...chambers.map((c) => c.sortOrder)) + 1 : 0, '', '', '', '', [], '', ''), name: body.name as Bilingual, address: { en: (body.address as Bilingual).en, bn: (body.address as Bilingual).bn ?? '' }, offlineFeeText: String(body.offlineFeeText ?? ''), openDays: Array.isArray(body.openDays) ? (body.openDays as string[]) : [], opensAt: String(body.opensAt ?? '10:00'), closesAt: String(body.closesAt ?? '17:00') });
		chambers.push(created);
		return send(response, 201, created);
	}
	const chamberRoute = /^\/api\/chambers\/([^/]+)(\/move)?$/.exec(url.pathname);
	if (chamberRoute) {
		const id = decodeURIComponent(chamberRoute[1]!);
		const found = chambers.find((c) => c.id === id);
		if (method === 'GET' && !chamberRoute[2]) return found ? send(response, 200, found) : send(response, 404, { message: 'Chamber not found.' });
		if (method === 'PATCH' || method === 'DELETE') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Chamber not found.' });
			if (method === 'DELETE') {
				chambers = chambers.filter((c) => c.id !== id);
				return send(response, 200, { message: 'Chamber deleted.' });
			}
			if (chamberRoute[2]) {
				const { direction } = await readBody(request);
				if (direction !== 'up' && direction !== 'down') return send(response, 400, { message: 'direction is not valid.' });
				const ordered = [...chambers].sort((a, b) => a.sortOrder - b.sortOrder);
				const at = ordered.indexOf(found);
				const other = ordered[direction === 'up' ? at - 1 : at + 1];
				if (other) [found.sortOrder, other.sortOrder] = [other.sortOrder, found.sortOrder];
				return send(response, 200, found);
			}
			if ((request.headers['content-type'] ?? '').startsWith('multipart/form-data')) {
				for await (const _chunk of request) void _chunk;
				found.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png`;
				return send(response, 200, found);
			}
			const body = await readBody(request);
			if (body.name !== undefined && !bilingual(body.name)) return send(response, 400, { message: 'name.bn is not valid.' });
			if (body.name) found.name = body.name as Bilingual;
			if (body.address) found.address = body.address as Bilingual;
			if (typeof body.offlineFeeText === 'string') found.offlineFeeText = body.offlineFeeText;
			if (Array.isArray(body.openDays)) found.openDays = body.openDays as string[];
			if (typeof body.opensAt === 'string') found.opensAt = body.opensAt;
			if (typeof body.closesAt === 'string') found.closesAt = body.closesAt;
			Object.assign(found, derive(found));
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/expertise' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const list = [...expertise].sort((a, b) => a.sortOrder - b.sortOrder);
		const slice = list.slice((page - 1) * limit, page * limit).map((area) => ({ id: area.id, doctorId: area.doctorId, slug: area.slug, title: area.title, imageUrl: area.imageUrl, imageAlt: area.imageAlt, hasBangla: area.hasBangla, sortOrder: area.sortOrder, createdAt: area.createdAt, updatedAt: area.updatedAt }));
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/expertise' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const { fields, files } = await readMultipart(request);
		const body = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, parsed(value)]));
		if (!files.includes('image')) return send(response, 400, { message: 'image is not valid.' });
		const problem = expertiseProblem(body, true);
		if (problem) return send(response, 400, { message: problem });
		const base = slugOf((body.title as Bilingual).en);
		let slug = base;
		for (let n = 2; expertise.some((area) => area.slug === slug); n += 1) slug = `${base}-${n}`;
		counter += 1;
		const created = { id: `area-${counter}`, doctorId: 'doctor-1', slug, title: body.title as Bilingual, imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png`, imageAlt: null, hasBangla: (body.title as Bilingual).bn.trim() !== '', sortOrder: expertise.length ? Math.max(...expertise.map((a) => a.sortOrder)) + 1 : 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), introduction: body.introduction as Bilingual, closingHeading: (body.closingHeading as Bilingual) ?? null, closingText: (body.closingText as Bilingual) ?? null, sections: [] } as ExpertiseRecord;
		const bad = applyExpertiseSections(created, (body.sections as Record<string, unknown>[] | undefined) ?? [], files);
		if (bad) return send(response, 400, { message: bad });
		expertise.push(created);
		return send(response, 201, created);
	}
	const expertiseRoute = /^\/api\/expertise\/([^/]+)$/.exec(url.pathname);
	if (expertiseRoute) {
		const key = decodeURIComponent(expertiseRoute[1]!);
		const found = expertise.find((area) => area.id === key || area.slug === key);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'Expertise not found.' });
		if (method === 'DELETE' || method === 'PATCH') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Expertise not found.' });
			if (method === 'DELETE') {
				expertise = expertise.filter((area) => area !== found);
				return send(response, 200, { message: 'Expertise deleted.' });
			}
			const multipart = (request.headers['content-type'] ?? '').startsWith('multipart/form-data');
			const { fields, files } = multipart ? await readMultipart(request) : { fields: {} as Record<string, string>, files: [] as string[] };
			const body = multipart ? Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, parsed(v)])) : await readBody(request);
			const problem = expertiseProblem(body, false);
			if (problem) return send(response, 400, { message: problem });
			if (body.title !== undefined) found.title = body.title as Bilingual;
			if (body.introduction !== undefined) found.introduction = body.introduction as Bilingual;
			if (body.closingHeading !== undefined) found.closingHeading = body.closingHeading as Bilingual;
			if (body.closingText !== undefined) found.closingText = body.closingText as Bilingual;
			if (body.imageUrl === null) found.imageUrl = null;
			if (files.includes('image')) found.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?m=${Date.now()}`;
			if (body.sections !== undefined) {
				const bad = applyExpertiseSections(found, body.sections as Record<string, unknown>[], files);
				if (bad) return send(response, 400, { message: bad });
			}
			found.hasBangla = [found.title, found.introduction].some((item) => item.bn.trim() !== '');
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/health-videos' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const list = [...videos].sort((a, b) => a.sortOrder - b.sortOrder);
		const slice = list.slice((page - 1) * limit, page * limit);
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/health-videos' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const { fields, files } = await readMultipart(request);
		const title = parsed(fields.title);
		if (!pairOk(title)) return send(response, 400, { message: 'title.bn is not valid.' });
		if (!parseYoutubeId(String(fields.youtubeUrl ?? '').trim())) return send(response, 400, { message: 'youtubeUrl is not valid.' });
		counter += 1;
		const created = { id: `video-${counter}`, doctorId: 'doctor-1', title, ...youtubeFields(String(fields.youtubeUrl).trim()), imageUrl: files.includes('image') ? `${MOCK_BACKEND_URL}/uploads/mock.png` : null, imageAlt: null, hasBangla: (title as Bilingual).bn.trim() !== '', sortOrder: videos.length ? Math.max(...videos.map((v) => v.sortOrder)) + 1 : 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as VideoRecord;
		videos.push(created);
		return send(response, 201, created);
	}
	const videoRoute = /^\/api\/health-videos\/([^/]+)(\/move)?$/.exec(url.pathname);
	if (videoRoute) {
		const found = videos.find((video) => video.id === decodeURIComponent(videoRoute[1]!));
		if (method === 'GET' && !videoRoute[2]) return found ? send(response, 200, found) : send(response, 404, { message: 'Video not found.' });
		if (method === 'DELETE' || method === 'PATCH') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Video not found.' });
			if (method === 'DELETE') {
				videos = videos.filter((video) => video !== found);
				return send(response, 200, { message: 'Video deleted.' });
			}
			if (videoRoute[2]) {
				const { direction } = await readBody(request);
				if (direction !== 'up' && direction !== 'down') return send(response, 400, { message: 'direction is not valid.' });
				const ordered = [...videos].sort((a, b) => a.sortOrder - b.sortOrder);
				const at = ordered.indexOf(found);
				const other = ordered[direction === 'up' ? at - 1 : at + 1];
				if (other) [found.sortOrder, other.sortOrder] = [other.sortOrder, found.sortOrder];
				return send(response, 200, found);
			}
			if ((request.headers['content-type'] ?? '').startsWith('multipart/form-data')) {
				const { files } = await readMultipart(request);
				if (files.includes('image')) found.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?v=${Date.now()}`;
				return send(response, 200, found);
			}
			const body = await readBody(request);
			if (body.title !== undefined && !pairOk(body.title)) return send(response, 400, { message: 'title.bn is not valid.' });
			if (body.youtubeUrl !== undefined && !parseYoutubeId(String(body.youtubeUrl))) return send(response, 400, { message: 'youtubeUrl is not valid.' });
			if (body.title) found.title = body.title as Bilingual;
			if (body.youtubeUrl) Object.assign(found, youtubeFields(String(body.youtubeUrl)));
			if (body.imageUrl === null) found.imageUrl = null;
			found.hasBangla = found.title.bn.trim() !== '';
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/blog' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const slice = blog.slice((page - 1) * limit, page * limit).map((post) => ({ id: post.id, doctorId: post.doctorId, slug: post.slug, title: post.title, publishedOn: post.publishedOn, publishedOnText: post.publishedOnText, imageUrl: post.imageUrl, imageAlt: post.imageAlt, hasBangla: post.hasBangla, createdAt: post.createdAt, updatedAt: post.updatedAt }));
		return send(response, 200, { items: slice, page, limit, total: blog.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/blog' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const { fields, files } = await readMultipart(request);
		const body = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, key === 'publishedOn' ? value : parsed(value)]));
		if (!files.includes('image')) return send(response, 400, { message: 'image is not valid.' });
		const problem = blogProblem(body, true);
		if (problem) return send(response, 400, { message: problem });
		const base = slugOf(String((body.title as Bilingual).en).split('\n').join(' '));
		let slug = base;
		for (let n = 2; blog.some((post) => post.slug === slug); n += 1) slug = `${base}-${n}`;
		counter += 1;
		const iso = parseDay(body.publishedOn);
		const created = { id: `post-${counter}`, doctorId: 'doctor-1', slug, title: body.title as Bilingual, publishedOn: iso, publishedOnText: blogDate(iso), imageUrl: `${MOCK_BACKEND_URL}/uploads/mock.png`, imageAlt: null, hasBangla: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), introduction: body.introduction as Bilingual, textSections: [], imageSections: [], listSections: [] } as BlogRecord;
		const bad = applySections(created, body, files);
		if (bad) return send(response, 400, { message: bad });
		created.hasBangla = [created.title, created.introduction, ...created.textSections.map((section) => section.heading)].some((item) => item.bn.trim() !== '');
		blog.unshift(created);
		return send(response, 201, created);
	}
	const blogRoute = /^\/api\/blog\/([^/]+)$/.exec(url.pathname);
	if (blogRoute) {
		const key = decodeURIComponent(blogRoute[1]!);
		const found = blog.find((post) => post.id === key || post.slug === key);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'Blog post not found.' });
		if (method === 'DELETE' || method === 'PATCH') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Blog post not found.' });
			if (method === 'DELETE') {
				blog = blog.filter((post) => post !== found);
				return send(response, 200, { message: 'Blog post deleted.' });
			}
			const multipart = (request.headers['content-type'] ?? '').startsWith('multipart/form-data');
			const { fields, files } = multipart ? await readMultipart(request) : { fields: {} as Record<string, string>, files: [] as string[] };
			const body = multipart ? Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, parsed(v)])) : await readBody(request);
			const problem = blogProblem(body, false);
			if (problem) return send(response, 400, { message: problem });
			if (body.title !== undefined) found.title = body.title as Bilingual;
			if (body.introduction !== undefined) found.introduction = body.introduction as Bilingual;
			if (body.publishedOn !== undefined) {
				found.publishedOn = parseDay(body.publishedOn);
				found.publishedOnText = blogDate(found.publishedOn);
			}
			if (body.imageUrl === null) found.imageUrl = null;
			if (files.includes('image')) found.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?m=${Date.now()}`;
			if (['textSections', 'imageSections', 'listSections'].some((k) => body[k] !== undefined)) {
				const bad = applySections(found, body, files);
				if (bad) return send(response, 400, { message: bad });
			}
			found.hasBangla = [found.title, found.introduction].some((item) => item.bn.trim() !== '');
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/about') {
		if (method === 'GET') return about ? send(response, 200, about) : send(response, 404, { message: 'Not found.' });
		if (method === 'POST' || method === 'PUT') {
			if (refuseWrite(request, response)) return;
			const multipart = (request.headers['content-type'] ?? '').startsWith('multipart/form-data');
			const { fields, files } = multipart ? await readMultipart(request) : { fields: {} as Record<string, string>, files: [] as string[] };
			const body = multipart ? Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, parsed(value)])) : await readBody(request);
			if (method === 'PUT' && !about) return send(response, 404, { message: 'Not found.' });
			if (method === 'POST' && about) return send(response, 409, { message: 'The About page already exists.' });
			if (method === 'POST') for (const picture of ['image', 'educationImage', 'expertiseImage']) if (!files.includes(picture)) return send(response, 400, { message: `${picture} is not valid.` });
			const problem = aboutProblem(body, method === 'POST');
			if (problem) return send(response, 400, { message: problem });
			const target: AboutRecord = about ?? ({ id: 'about-new', doctorId: 'doctor-1', imageUrl: null, imageAlt: null, educationImageUrl: null, educationImageAlt: null, expertiseImageUrl: null, expertiseImageAlt: null, onlineImageUrl: null, onlineImageAlt: null, whyCards: [], hasBangla: false, createdAt: NOW, updatedAt: NOW } as unknown as AboutRecord);
			applyAbout(target, body);
			const stamp = Date.now();
			if (files.includes('image')) target.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?i=${stamp}`;
			if (files.includes('educationImage')) target.educationImageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?e=${stamp}`;
			if (files.includes('expertiseImage')) target.expertiseImageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?x=${stamp}`;
			if (files.includes('onlineImage')) target.onlineImageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?o=${stamp}`;
			about = target;
			return send(response, method === 'POST' ? 201 : 200, target);
		}
	}

	if (url.pathname === '/api/services' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const search = (url.searchParams.get('search') ?? '').toLowerCase();
		const list = [...services].sort((a, b) => a.sortOrder - b.sortOrder).filter((service) => !search || `${service.name.en} ${service.name.bn}`.toLowerCase().includes(search));
		const slice = list.slice((page - 1) * limit, page * limit).map((service) => ({ id: service.id, doctorId: service.doctorId, slug: service.slug, name: service.name, imageUrl: service.imageUrl, imageAlt: service.imageAlt, hasBangla: service.hasBangla, sortOrder: service.sortOrder, createdAt: service.createdAt, updatedAt: service.updatedAt }));
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/services' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const { fields, files } = await readMultipart(request);
		const body = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, parsed(value)]));
		for (const picture of ['image', 'audienceImage', 'whyImage']) if (!files.includes(picture)) return send(response, 400, { message: `${picture} is not valid.` });
		const problem = serviceProblem(body, true);
		if (problem) return send(response, 400, { message: problem });
		const base = slugOf((body.name as Bilingual).en);
		let slug = base;
		for (let n = 2; services.some((service) => service.slug === slug); n += 1) slug = `${base}-${n}`;
		counter += 1;
		const picture = `${MOCK_BACKEND_URL}/uploads/mock.png`;
		const created = { id: `service-${counter}`, doctorId: 'doctor-1', slug, imageUrl: picture, imageAlt: null, hasBangla: false, sortOrder: services.length ? Math.max(...services.map((s) => s.sortOrder)) + 1 : 0, createdAt: new Date().toISOString(), updatedAt: NOW, introduction: { en: '', bn: '' }, includedItems: [], audienceItems: [], audienceImageUrl: picture, audienceImageAlt: null, consultationApproach: { en: '', bn: '' }, consultationApproachSecond: { en: '', bn: '' }, consultationApproachFull: { en: '', bn: '' }, whyHeading: { en: '', bn: '' }, whyItems: [], whyImageUrl: picture, whyImageAlt: null } as unknown as ServiceRecord;
		applyService(created, { audienceItems: [], whyItems: [], ...body });
		services.push(created);
		return send(response, 201, created);
	}
	const serviceRoute = /^\/api\/services\/([^/]+)$/.exec(url.pathname);
	if (serviceRoute) {
		const key = decodeURIComponent(serviceRoute[1]!);
		const found = services.find((service) => service.id === key || service.slug === key);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'Service not found.' });
		if (method === 'DELETE' || method === 'PATCH') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Service not found.' });
			if (method === 'DELETE') {
				services = services.filter((service) => service !== found);
				return send(response, 200, { message: 'Service deleted.' });
			}
			if ((request.headers['content-type'] ?? '').startsWith('multipart/form-data')) {
				const { files } = await readMultipart(request);
				if (files.includes('image')) found.imageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?i=${Date.now()}`;
				if (files.includes('audienceImage')) found.audienceImageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?a=${Date.now()}`;
				if (files.includes('whyImage')) found.whyImageUrl = `${MOCK_BACKEND_URL}/uploads/mock.png?w=${Date.now()}`;
				return send(response, 200, found);
			}
			const body = await readBody(request);
			const problem = serviceProblem(body, false);
			if (problem) return send(response, 400, { message: problem });
			applyService(found, body);
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/settings') {
		if (method === 'GET') return settings ? send(response, 200, settings) : send(response, 404, { message: 'Settings not found.' });
		if (method === 'POST' || method === 'PUT') {
			if (refuseWrite(request, response)) return;
			const body = await readBody(request);
			if (method === 'POST' && settings) return send(response, 409, { message: 'Settings already exist.' });
			if (method === 'PUT' && !settings) return send(response, 404, { message: 'Settings not found.' });
			const problem = settingsProblem(body, method === 'POST');
			if (problem) return send(response, 400, { message: problem });
			const target = settings ?? { id: 'settings-new', doctorId: 'doctor-1', clinicEmail: '', clinicPhone: '', addresses: [], openingHours: [], onlineFeeText: null, onlineOpenDays: [], onlineOpensAt: '', onlineClosesAt: '', appointmentTimings: [], socialLinks: [], hasBangla: false, updatedAt: NOW };
			applySettings(target, body);
			settings = target;
			return send(response, method === 'POST' ? 201 : 200, target);
		}
	}

	if (url.pathname === '/api/fees' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 10);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const type = url.searchParams.get('type');
		// like the real backend: without a token only the plans shown on the website
		const list = [...fees].sort((a, b) => a.sortOrder - b.sortOrder).filter((fee) => (tokenOf(request) || fee.showOnWebsite) && (!type || fee.type === type));
		const slice = list.slice((page - 1) * limit, page * limit);
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/fees' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		const n = body.name as Partial<Bilingual> | undefined;
		const per = body.perLabel as Partial<Bilingual> | undefined;
		if (!text(n?.en) || typeof n?.bn !== 'string') return send(response, 400, { message: 'name.bn is not valid.' });
		if (body.type !== 'OFFLINE' && body.type !== 'ONLINE') return send(response, 400, { message: 'type is not valid.' });
		if (!text(body.priceText)) return send(response, 400, { message: 'priceText is not valid.' });
		if (!text(per?.en) || typeof per?.bn !== 'string') return send(response, 400, { message: 'perLabel is not valid.' });
		counter += 1;
		const highlighted = body.highlighted === true;
		if (highlighted) for (const other of fees) if (other.type === body.type) other.highlighted = false;
		const created = feeOf(`fee-${counter}`, fees.length ? Math.max(...fees.map((f) => f.sortOrder)) + 1 : 0, body.type, n!.en!, n!.bn, body.priceText as string, [], {
			perLabel: per as Bilingual,
			shortDescription: (body.shortDescription as Bilingual | undefined) ?? null,
			duration: (body.duration as Bilingual | undefined) ?? null,
			highlighted,
			showOnWebsite: body.showOnWebsite !== false,
			listHeading: (body.listHeading as Bilingual | undefined) ?? null,
			includedItems: (body.includedItems as Bilingual[] | undefined) ?? [],
			buttonText: (body.buttonText as Bilingual | undefined) ?? null,
		});
		fees.push(created);
		return send(response, 201, created);
	}
	const feeRoute = /^\/api\/fees\/([^/]+)$/.exec(url.pathname);
	if (feeRoute) {
		const id = decodeURIComponent(feeRoute[1]!);
		const found = fees.find((fee) => fee.id === id);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'Fee not found.' });
		if (method === 'PATCH' || method === 'DELETE') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Fee not found.' });
			if (method === 'DELETE') {
				fees = fees.filter((fee) => fee.id !== id);
				return send(response, 200, { message: 'Fee deleted.' });
			}
			const body = await readBody(request);
			if (body.type !== undefined && body.type !== 'OFFLINE' && body.type !== 'ONLINE') return send(response, 400, { message: 'type is not valid.' });
			if (body.buttonText === null) return send(response, 400, { message: 'buttonText is not valid.' });
			if (body.name !== undefined && (!text((body.name as Bilingual).en) || typeof (body.name as Bilingual).bn !== 'string')) return send(response, 400, { message: 'name.bn is not valid.' });
			if (body.priceText !== undefined && !text(body.priceText)) return send(response, 400, { message: 'priceText is not valid.' });
			for (const key of ['name', 'perLabel', 'shortDescription', 'duration', 'listHeading', 'includedItems', 'buttonText', 'priceText', 'type', 'showOnWebsite'] as const) {
				if (body[key] !== undefined) (found as unknown as Record<string, unknown>)[key] = body[key];
			}
			if (body.highlighted !== undefined) {
				found.highlighted = body.highlighted === true;
				if (found.highlighted) for (const other of fees) if (other !== found && other.type === found.type) other.highlighted = false;
			}
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/reviews' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 6);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		const search = (url.searchParams.get('search') ?? '').toLowerCase();
		const list = [...reviews].sort((a, b) => b.sortOrder - a.sortOrder).filter((r) => !search || `${r.patientName} ${r.body.en} ${r.body.bn}`.toLowerCase().includes(search));
		const slice = list.slice((page - 1) * limit, page * limit);
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/reviews' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		const b = body.body as Partial<Bilingual> | undefined;
		if (!text(b?.en)) return send(response, 400, { message: 'body.en is not valid.' });
		if (typeof b?.bn !== 'string') return send(response, 400, { message: 'body.bn is not valid.' });
		if (!text(body.patientName)) return send(response, 400, { message: 'patientName is not valid.' });
		if (!Number.isInteger(body.rating) || (body.rating as number) < 1 || (body.rating as number) > 5) return send(response, 400, { message: 'rating is not valid.' });
		counter += 1;
		const created = reviewOf(`review-${counter}`, reviews.length ? Math.max(...reviews.map((r) => r.sortOrder)) + 1 : 0, b.en!, b.bn, body.patientName as string, body.rating as number, (body.label as Bilingual | undefined) ?? { en: 'Patient', bn: 'রোগী' });
		reviews.push(created);
		return send(response, 201, created);
	}
	const reviewRoute = /^\/api\/reviews\/([^/]+)$/.exec(url.pathname);
	if (reviewRoute) {
		const id = decodeURIComponent(reviewRoute[1]!);
		const found = reviews.find((r) => r.id === id);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'Review not found.' });
		if (method === 'PATCH' || method === 'DELETE') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'Review not found.' });
			if (method === 'DELETE') {
				reviews = reviews.filter((r) => r.id !== id);
				return send(response, 200, { message: 'Review deleted.' });
			}
			const body = await readBody(request);
			if (body.body !== undefined && (!text((body.body as Bilingual).en) || typeof (body.body as Bilingual).bn !== 'string')) return send(response, 400, { message: 'body.bn is not valid.' });
			if (body.rating !== undefined && (!Number.isInteger(body.rating) || (body.rating as number) < 1 || (body.rating as number) > 5)) return send(response, 400, { message: 'rating is not valid.' });
			if (body.body) found.body = body.body as Bilingual;
			if (typeof body.patientName === 'string' && body.patientName.trim()) found.patientName = body.patientName;
			if (body.label) found.label = body.label as Bilingual;
			if (typeof body.rating === 'number') Object.assign(found, { rating: body.rating, ratingText: body.rating.toFixed(1) });
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}

	if (url.pathname === '/api/auth/logout' && method === 'POST') return send(response, 200, { message: 'Signed out.' });
	if (url.pathname === '/api/auth/profile') {
		if (refuseWrite(request, response, method === 'GET')) return;
		const profile = profileOf(tokenOf(request));
		const own = () => ({ id: 'patient-1', role: 'PATIENT', phone: '+8801680092067', countryCode: '+880', locale: 'EN', profile });
		if (method === 'GET') return send(response, 200, own());
		if (method === 'PATCH') {
			const body = await readBody(request);
			if (body.gender !== undefined && !GENDERS.has(String(body.gender))) return send(response, 400, { message: 'gender is not valid.' });
			if (body.bloodGroup !== undefined && !BLOOD.test(String(body.bloodGroup))) return send(response, 400, { message: 'bloodGroup is not valid.' });
			for (const key of Object.keys(profile) as (keyof typeof profile)[]) if (typeof body[key] === 'string') (profile as Record<string, unknown>)[key] = body[key];
			return send(response, 200, own());
		}
	}

	if (url.pathname === '/api/faq' && method === 'GET') {
		const limit = Number(url.searchParams.get('limit') ?? 6);
		const page = Number(url.searchParams.get('page') ?? 1);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(response, 400, { message: 'limit is not valid.' });
		if (!Number.isInteger(page) || page < 1) return send(response, 400, { message: 'page is not valid.' });
		let list = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
		if (url.searchParams.get('onHomePage') === 'true') list = list.filter((item) => item.onHomePage);
		const slice = list.slice((page - 1) * limit, page * limit);
		return send(response, 200, { items: slice, page, limit, total: list.length, showingFrom: slice.length ? (page - 1) * limit + 1 : 0, showingTo: (page - 1) * limit + slice.length });
	}
	if (url.pathname === '/api/faq' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		if (body.onHomePage !== undefined) return send(response, 400, { message: 'onHomePage is not valid.' });
		if (!bilingual(body.question)) return send(response, 400, { message: 'question is required in both languages.' });
		if (!bilingual(body.answer)) return send(response, 400, { message: 'answer is required in both languages.' });
		counter += 1;
		const created: Faq = {
			id: `faq-${counter}`,
			doctorId: 'doctor-1',
			question: body.question,
			answer: body.answer,
			sortOrder: items.length ? Math.max(...items.map((item) => item.sortOrder)) + 1 : 0,
			onHomePage: true,
			createdAt: NOW,
			updatedAt: NOW,
		};
		items.push(created);
		return send(response, 201, created);
	}
	const one = /^\/api\/faq\/([^/]+)$/.exec(url.pathname);
	if (one) {
		const id = decodeURIComponent(one[1]!);
		const found = items.find((item) => item.id === id);
		if (method === 'GET') return found ? send(response, 200, found) : send(response, 404, { message: 'FAQ not found.' });
		if (method === 'PATCH' || method === 'DELETE') {
			if (refuseWrite(request, response)) return;
			if (!found) return send(response, 404, { message: 'FAQ not found.' });
			if (method === 'DELETE') {
				items = items.filter((item) => item.id !== id);
				return send(response, 200, { message: 'FAQ deleted.' });
			}
			const body = await readBody(request);
			// like the real backend: the home page flag cannot be written
			if (body.onHomePage !== undefined) return send(response, 400, { message: 'onHomePage is not valid.' });
			if (body.question !== undefined && !bilingual(body.question)) return send(response, 400, { message: 'question is not valid.' });
			if (body.answer !== undefined && !bilingual(body.answer)) return send(response, 400, { message: 'answer is not valid.' });
			if (body.question) found.question = body.question as Bilingual;
			if (body.answer) found.answer = body.answer as Bilingual;
			if (typeof body.sortOrder === 'number') found.sortOrder = body.sortOrder;
			found.updatedAt = new Date().toISOString();
			return send(response, 200, found);
		}
	}
	const compounderOne = /^\/api\/compounders\/([^/]+)(\/status|\/permissions)?$/.exec(url.pathname);
	if (compounderOne && method === 'PATCH') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		const tail = compounderOne[2] ?? '';
		if (tail === '/status') {
			if (body.status !== 'active' && body.status !== 'inactive') return send(response, 400, { message: 'status is not valid.' });
			return send(response, 200, { id: decodeURIComponent(compounderOne[1]!), status: body.status });
		}
		if (tail === '/permissions') {
			if (!Array.isArray(body.permissions)) return send(response, 400, { message: 'permissions is not valid.' });
			return send(response, 200, { id: decodeURIComponent(compounderOne[1]!), permissions: body.permissions });
		}
		if (typeof body.fullName !== 'string' || !body.fullName.trim()) return send(response, 400, { message: 'fullName is required.' });
		return send(response, 200, {
			id: decodeURIComponent(compounderOne[1]!),
			fullName: body.fullName.trim(),
			phone: typeof body.phone === 'string' ? body.phone : '',
			email: typeof body.email === 'string' ? body.email : '',
			status: 'active',
		});
	}

	if (url.pathname === '/__notifications' && method === 'POST') {
		const body = await readBody(request);
		counter += 1;
		const created = {
			id: `ntf-${counter}`,
			type: typeof body.type === 'string' ? body.type : 'document-uploaded',
			read: body.read === true,
			createdAt: new Date().toISOString(),
			message: typeof body.message === 'string' ? body.message : 'Notification',
			...(typeof body.documentName === 'string' ? { documentName: body.documentName } : {}),
			...(typeof body.documentId === 'string' ? { documentId: body.documentId } : {}),
		};
		notes.unshift(created);
		return send(response, 201, created);
	}
	if (url.pathname === '/api/notifications' && method === 'GET') {
		if (refuseWrite(request, response, true)) return;
		const box = notesOf(tokenOf(request));
		return send(response, 200, { items: box.items, role: box.role, unreadCount: box.items.filter((item) => !item.read).length });
	}
	if (url.pathname === '/api/notifications/read-all' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		await readBody(request);
		const box = notesOf(tokenOf(request));
		for (const item of box.items) item.read = true;
		return send(response, 200, { unreadCount: 0 });
	}
	const noteRead = /^\/api\/notifications\/([^/]+)\/read$/.exec(url.pathname);
	if (noteRead && method === 'PATCH') {
		if (refuseWrite(request, response)) return;
		await readBody(request);
		const box = notesOf(tokenOf(request));
		const found = box.items.find((item) => item.id === decodeURIComponent(noteRead[1]!));
		if (!found) return send(response, 404, { message: 'Notification not found.' });
		found.read = true;
		return send(response, 200, found);
	}
	const noteOne = /^\/api\/notifications\/([^/]+)$/.exec(url.pathname);
	if (noteOne && (method === 'GET' || method === 'DELETE')) {
		const box = notesOf(tokenOf(request));
		const found = box.items.find((item) => item.id === decodeURIComponent(noteOne[1]!));
		if (method === 'GET') {
			if (refuseWrite(request, response, true)) return;
			return found ? send(response, 200, [found]) : send(response, 404, { message: 'Notification not found.' });
		}
		if (refuseWrite(request, response)) return;
		if (!found) return send(response, 404, { message: 'Notification not found.' });
		box.replace(box.items.filter((item) => item.id !== found.id));
		return send(response, 200, { message: 'Notification deleted.' });
	}

	if (url.pathname === '/api/compounders' && method === 'POST') {
		if (refuseWrite(request, response)) return;
		const body = await readBody(request);
		if (typeof body.fullName !== 'string' || !body.fullName.trim()) return send(response, 400, { message: 'fullName is required.' });
		if (typeof body.phone !== 'string' || !body.phone.trim()) return send(response, 400, { message: 'phone is required.' });
		counter += 1;
		return send(response, 201, {
			id: `cmp-api-${counter}`,
			fullName: body.fullName.trim(),
			phone: body.phone,
			countryCode: '+880',
			email: typeof body.email === 'string' ? body.email : '',
			status: 'active',
			enabledCount: 0,
			areaCount: 0,
			createdAt: new Date().toISOString(),
		});
	}

	return send(response, 404, { message: 'Not found.' });
}

export function startMockBackend(): Promise<Server> {
	const server = createServer((request, response) => {
		handle(request, response).catch(() => send(response, 500, { message: 'mock failed' }));
	});
	return new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(MOCK_BACKEND_PORT, 'localhost', () => resolve(server));
	});
}
