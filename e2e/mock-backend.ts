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
		return send(response, 200, { ok: true });
	}
	if (url.pathname === '/__state') return send(response, 200, { items, chambers, reviews });

	if (url.pathname === '/uploads/mock.png') {
		response.writeHead(200, { 'Content-Type': 'image/png' });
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
