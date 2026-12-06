import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	createRecord,
	createWebsiteAppointment,
	deleteRecord,
	listRecords,
	moveRecord,
	saveAboutPage,
	saveClinicSettings,
	updateRecord,
} from './admin-api';
import { clinicToForm, getAdminConfig } from '../dashboard/admin-config';
import { readFresh } from './server';

let dir = '';
const dirs: string[] = [];

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-data-'));
	dirs.push(dir);
	vi.stubEnv('CONTENT_DATA_DIR', dir);
	vi.stubEnv('VERCEL', '');
});

afterAll(async () => {
	vi.unstubAllEnvs();
	await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

// A short, simple collection to try the saving on (the FAQ is kept by the backend now, not here).
const review = { quote: 'Free parking behind the clinic.', name: 'Parking Fan', role: 'Patient', rating: '5' };

describe('create, update and delete a record', () => {
	test('creating a review saves it to a file and puts the built-in items first-class alongside it', async () => {
		const before = (await listRecords('reviews')).length;
		const result = await createRecord('reviews', review);
		expect(result.status).toBe(201);
		const saved = JSON.parse(await readFile(path.join(dir, 'reviews.json'), 'utf8')) as { id: string; quote: string }[];
		expect(saved).toHaveLength(before + 1);
		// the newest review goes first
		expect(saved[0]?.quote).toBe(review.quote);
		expect(saved[0]?.id).toBe('parking-fan');
	});

	test('new blog posts are added at the top', async () => {
		const result = await createRecord('blog', {
			titleLead: 'Winter Health:',
			titleRest: 'Staying Well',
			date: 'December 1, 2026',
			image: { src: '/assets/article-diabetes.webp', alt: 'x', width: 100, height: 100 },
			intro: 'Tips for the cold months.',
			sections: [{ heading: 'Layers', body: 'Dress warmly.' }],
			splitSections: [],
			listSections: [],
		});
		expect(result.status).toBe(201);
		const posts = await listRecords('blog');
		expect(posts[0]?.slug).toBe('winter-health-staying-well');
	});

	test('invalid input is rejected with errors and nothing is written', async () => {
		const result = await createRecord('reviews', { quote: '', name: '', role: '', rating: '5' });
		expect(result.status).toBe(422);
		expect((result.body as { errors: Record<string, string> }).errors.quote).toBeDefined();
		await expect(readFile(path.join(dir, 'reviews.json'), 'utf8')).rejects.toThrow();
	});

	test('updating changes only that record', async () => {
		const created = (await createRecord('reviews', review)).body as { id: string };
		const result = await updateRecord('reviews', created.id, { ...review, quote: 'Updated quote.' });
		expect(result.status).toBe(200);
		const items = await listRecords('reviews');
		expect(items.find((i) => i.id === created.id)?.quote).toBe('Updated quote.');
		expect(items.filter((i) => i.id !== created.id).every((i) => i.quote !== 'Updated quote.')).toBe(true);
	});

	test('updating or deleting a missing record gives 404', async () => {
		expect((await updateRecord('reviews', 'nope', review)).status).toBe(404);
		expect((await deleteRecord('reviews', 'nope')).status).toBe(404);
	});

	test('deleting removes the record', async () => {
		const created = (await createRecord('reviews', review)).body as { id: string };
		const before = (await listRecords('reviews')).length;
		const result = await deleteRecord('reviews', created.id);
		expect(result.status).toBe(200);
		expect(await listRecords('reviews')).toHaveLength(before - 1);
	});

	test('an unknown collection is a 404', async () => {
		expect((await createRecord('secrets', review)).status).toBe(404);
	});

	test('two quick saves in a row never lose each other', async () => {
		const before = (await listRecords('reviews')).length;
		await Promise.all([
			createRecord('reviews', { ...review, name: 'Person One' }),
			createRecord('reviews', { ...review, name: 'Person Two' }),
			createRecord('reviews', { ...review, name: 'Person Three' }),
		]);
		expect(await listRecords('reviews')).toHaveLength(before + 3);
	});

	test('only one fee plan of a type stays highlighted after saving a highlighted one', async () => {
		const typeOf = (p: unknown) => (p as { category?: string }).category ?? 'offline';
		const plans = await listRecords('fees');
		const other = plans.find((p) => !p.featured && typeOf(p) === 'offline')!;
		const full = (await readFresh<Record<string, unknown>[]>('fees')).find((p) => p.id === other.id)!;
		await updateRecord('fees', other.id, { ...full, featured: true, features: full.features });
		const after = await listRecords('fees');
		// one highlight left in each type: the online one is untouched
		expect(after.filter((p) => p.featured && typeOf(p) === 'offline')).toHaveLength(1);
		expect(after.filter((p) => p.featured && typeOf(p) === 'online')).toHaveLength(1);
	});
});

describe('editing is switched off on a read-only host', () => {
	test('writes return 403 when running on Vercel', async () => {
		vi.stubEnv('VERCEL', '1');
		const result = await createRecord('reviews', review);
		expect(result.status).toBe(403);
		expect((result.body as { error: string }).error).toMatch(/turned off/i);
	});
});

describe('on a read-only host', () => {
	test('patients and appointments start empty instead of showing demo records', async () => {
		expect((await listRecords('appointments')).length).toBeGreaterThan(0);
		vi.stubEnv('VERCEL', '1');
		expect(await listRecords('appointments')).toEqual([]);
		expect(await listRecords('patients')).toEqual([]);
		// website content is still listed, from what was built into the site
		expect((await listRecords('blog')).length).toBeGreaterThan(0);
	});
});

describe('clinic settings', () => {
	test('saving updates the clinic email and keeps the rest', async () => {
		const clinic = await readFresh<Record<string, unknown>>('clinic');
		const result = await saveClinicSettings({ ...clinicToForm(clinic as never), email: 'new@clinic.com' });
		expect(result.status).toBe(200);
		const saved = await readFresh<{ email: string; phone: string }>('clinic');
		expect(saved.email).toBe('new@clinic.com');
		expect(saved.phone).toBe(clinic.phone);
	});

	test('a bad email is rejected', async () => {
		const clinic = await readFresh<Record<string, unknown>>('clinic');
		expect((await saveClinicSettings({ ...clinicToForm(clinic as never), email: 'nope' })).status).toBe(422);
	});

	test('the online video fee and hours are saved with the clinic details', async () => {
		const clinic = await readFresh<Record<string, unknown>>('clinic');
		const form = clinicToForm(clinic as never) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
		const result = await saveClinicSettings({ ...form, online: { ...form.online, fee: '$55' } });
		expect(result.status).toBe(200);
		const saved = await readFresh<{ online: { fee: string; days: number[]; from: string } }>('clinic');
		expect(saved.online.fee).toBe('৳55');
		expect(saved.online.days.every((day) => Number.isInteger(day))).toBe(true);
	});

	test('online hours with no day or with closing before opening are refused', async () => {
		const clinic = await readFresh<Record<string, unknown>>('clinic');
		const form = clinicToForm(clinic as never) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
		const noDays = Object.fromEntries(Object.keys(form.online.days).map((day) => [day, false]));
		const none = await saveClinicSettings({ ...form, online: { ...form.online, days: noDays } });
		expect(none.status).toBe(422);
		expect(none.body.errors).toHaveProperty(['online.days']);
		const backwards = await saveClinicSettings({ ...form, online: { ...form.online, from: '18:00', to: '09:00' } });
		expect(backwards.status).toBe(422);
		expect(backwards.body.errors).toHaveProperty(['online.to']);
	});
});

const chamber = (overrides: Record<string, unknown> = {}) => ({
	name: 'Lake Side Chamber',
	address: '9 Lake Road, Fremont, CA',
	offlineFee: '৳90',
	schedule: {
		days: { sunday: false, monday: true, tuesday: false, wednesday: true, thursday: false, friday: false, saturday: false },
		from: '10:00',
		to: '16:00',
	},
	...overrides,
});

describe('chambers', () => {
	test('a new chamber is saved with its days as numbers', async () => {
		const result = await createRecord('chambers', chamber());
		expect(result.status).toBe(201);
		const saved = (await listRecords('chambers')).at(-1)!;
		expect(saved).toMatchObject({ name: 'Lake Side Chamber', offlineFee: '৳90' });
		expect(saved.schedule).toEqual({ days: [1, 3], from: '10:00', to: '16:00', slotMinutes: 10 });
	});

	test('a chamber that is open on no day, or closes before it opens, is refused and nothing is written', async () => {
		const before = (await listRecords('chambers')).length;
		const noDays = chamber({ schedule: { ...chamber().schedule, days: { monday: false } } });
		const result = await createRecord('chambers', noDays);
		expect(result.status).toBe(422);
		expect(result.body.errors).toHaveProperty(['schedule.days']);
		const backwards = await createRecord('chambers', chamber({ schedule: { ...chamber().schedule, from: '16:00', to: '10:00' } }));
		expect(backwards.status).toBe(422);
		expect(backwards.body.errors).toHaveProperty(['schedule.to']);
		expect((await listRecords('chambers')).length).toBe(before);
	});

	test('the fee of a chamber can be changed', async () => {
		const first = (await listRecords('chambers'))[0]!;
		const form = { name: first.name, address: first.address, offlineFee: '$75', schedule: chamber().schedule };
		expect((await updateRecord('chambers', first.id, form)).status).toBe(200);
		expect((await listRecords('chambers'))[0]!.offlineFee).toBe('৳75');
	});
});

describe('display order of fee plans', () => {
	const order = async () => (await listRecords('fees')).map((plan) => plan.id);

	test('moving a plan up swaps it with the one before it of the same type', async () => {
		const before = await order();
		expect((await moveRecord('fees', 'standard', 'up')).status).toBe(200);
		const after = await order();
		expect(after.slice(0, 3)).toEqual(['standard', 'basic', 'comprehensive']);
		expect(after.slice(3)).toEqual(before.slice(3));
	});

	test('moving a plan down swaps it with the next one of the same type', async () => {
		await moveRecord('fees', 'basic', 'down');
		expect((await order()).slice(0, 3)).toEqual(['standard', 'basic', 'comprehensive']);
	});

	test('the first plan of a type cannot go up and the last cannot go down, and offline never swaps with online', async () => {
		const before = await order();
		expect((await moveRecord('fees', 'basic', 'up')).status).toBe(200);
		expect((await moveRecord('fees', 'comprehensive', 'down')).status).toBe(200);
		expect((await moveRecord('fees', 'online-basic', 'up')).status).toBe(200);
		expect(await order()).toEqual(before);
	});

	test('an unknown plan, a wrong direction and a list without an order are refused', async () => {
		expect((await moveRecord('fees', 'nope', 'up')).status).toBe(404);
		expect((await moveRecord('fees', 'basic', 'sideways')).status).toBe(400);
		expect((await moveRecord('reviews', 'michael-r', 'up')).status).toBe(400);
		expect((await moveRecord('nothing', 'x', 'up')).status).toBe(404);
	});

	test('on a read-only host it is refused like every other change', async () => {
		vi.stubEnv('VERCEL', '1');
		expect((await moveRecord('fees', 'standard', 'up')).status).toBe(403);
	});
});

describe('chamber photos and the online card', () => {
	const PHOTO = { src: '/assets/uploads/clinic-front.webp', alt: 'The front of the clinic', width: 1200, height: 800 };

	test('a chamber can be given a photo, and keeps it when its other details are edited', async () => {
		const [first] = await listRecords('chambers');
		const config = getAdminConfig('chambers')!;
		const form = config.toForm(first as never);
		expect((await updateRecord('chambers', first!.id, { ...form, image: PHOTO })).status).toBe(200);
		const saved = (await listRecords('chambers')).find((item) => item.id === first!.id)!;
		expect(saved.image).toEqual(PHOTO);
		await updateRecord('chambers', first!.id, { ...config.toForm(saved as never), address: '1 New Road, Oakland, CA' });
		const edited = (await listRecords('chambers')).find((item) => item.id === first!.id)!;
		expect(edited.address).toBe('1 New Road, Oakland, CA');
		expect(edited.image).toEqual(PHOTO);
	});

	test('a chamber without a photo has none saved at all', async () => {
		const [first] = await listRecords('chambers');
		const form = getAdminConfig('chambers')!.toForm(first as never);
		expect((await updateRecord('chambers', first!.id, form)).status).toBe(200);
		const saved = (await listRecords('chambers')).find((item) => item.id === first!.id)!;
		expect('image' in saved).toBe(false);
	});

	test('a photo link that is not an uploaded image or an https link is refused', async () => {
		const [first] = await listRecords('chambers');
		const form = getAdminConfig('chambers')!.toForm(first as never);
		expect((await updateRecord('chambers', first!.id, { ...form, image: { ...PHOTO, src: 'javascript:alert(1)' } })).status).toBe(422);
	});

	test('the About page can name the online card and give it a photo', async () => {
		const about = await readFresh<{ chambers: Record<string, unknown> }>('about');
		const result = await saveAboutPage({ ...about, chambers: { ...about.chambers, onlineTitle: 'Video visit', onlineHint: 'Wherever you are', onlineImage: PHOTO } });
		expect(result.status).toBe(200);
		const saved = await readFresh<{ chambers: { onlineTitle: string; onlineHint: string; onlineImage: typeof PHOTO } }>('about');
		expect(saved.chambers.onlineTitle).toBe('Video visit');
		expect(saved.chambers.onlineHint).toBe('Wherever you are');
		expect(saved.chambers.onlineImage).toEqual(PHOTO);
	});
});

describe('the About page', () => {
	type Stored = { hero: { title: string; intro: string; image: { src: string; alt: string; width: number; height: number } }; education: { items: string[] }; whyChoose: { features: { icon: string; title: string; body: string }[] }; bn?: unknown };
	const stored = async () => readFresh<Stored>('about');

	test('starts as the page that was written, with its Bangla', async () => {
		const about = await stored();
		expect(about.hero.title).toBe('About');
		expect(about.education.items.length).toBeGreaterThan(3);
		expect(about.whyChoose.features).toHaveLength(4);
		expect(about.bn).toBeTruthy();
	});

	test('saving the English changes the page, and the Bangla is kept', async () => {
		const about = await stored();
		const result = await saveAboutPage({ ...about, hero: { ...about.hero, title: 'About the doctor' } });
		expect(result.status).toBe(200);
		const saved = JSON.parse(await readFile(path.join(dir, 'about.json'), 'utf8')) as { hero: { title: string }; bn: unknown };
		expect(saved.hero.title).toBe('About the doctor');
		expect(saved.bn).toEqual(about.bn);
	});

	test('a list and the cards can grow and shrink', async () => {
		const about = await stored();
		const items = [...about.education.items, 'A new qualification'];
		const features = about.whyChoose.features.slice(0, 2);
		await saveAboutPage({ ...about, education: { ...about.education, items }, whyChoose: { ...about.whyChoose, features } });
		const after = await stored();
		expect(after.education.items.at(-1)).toBe('A new qualification');
		expect(after.whyChoose.features).toHaveLength(2);
	});

	test('a missing heading, a bad picture link or an unknown icon is refused', async () => {
		const about = await stored();
		expect((await saveAboutPage({ ...about, hero: { ...about.hero, title: ' ' } })).status).toBe(422);
		expect((await saveAboutPage({ ...about, hero: { ...about.hero, image: { ...about.hero.image, src: 'javascript:alert(1)' } } })).status).toBe(422);
		const features = about.whyChoose.features.map((feature, index) => (index === 0 ? { ...feature, icon: 'skull' } : feature));
		expect((await saveAboutPage({ ...about, whyChoose: { ...about.whyChoose, features } })).status).toBe(422);
		expect((await stored()).hero.title).toBe('About');
	});

	test('the Bangla tab saves only the Bangla and leaves the English as it is', async () => {
		const result = await saveAboutPage({ hero: { title: 'নতুন শিরোনাম' } }, 'bn');
		expect(result.status).toBe(200);
		const after = await stored();
		expect(after.hero.title).toBe('About');
		expect((after.bn as { hero: { title: string } }).hero.title).toBe('নতুন শিরোনাম');
	});

	test('a read-only host does not save', async () => {
		vi.stubEnv('VERCEL', '1');
		expect((await saveAboutPage({})).status).toBe(403);
	});
});

describe('appointments from the website form', () => {
	const request = { name: 'Jane Visitor', email: 'jane@example.com', phone: '+880 1712-345678', date: '2026-12-01', service: 'General Medicine Consultation', message: 'Cough for a week', website: '' };

	test('are saved as pending website requests', async () => {
		const result = await createWebsiteAppointment(request);
		expect(result.status).toBe(201);
		const list = await listRecords('appointments');
		const saved = list.find((a) => a.patient === 'Jane Visitor')!;
		expect(saved.status).toBe('pending');
		expect(saved.source).toBe('website');
		expect(saved.note).toBe('Cough for a week');
		expect(saved.phone).toBe('+880 1712-345678');
		expect(saved.time).toBe('');
	});

	test('a filled honeypot is silently dropped', async () => {
		const before = (await listRecords('appointments')).length;
		const result = await createWebsiteAppointment({ ...request, website: 'http://spam.example' });
		expect(result.status).toBe(200);
		expect(await listRecords('appointments')).toHaveLength(before);
	});

	test('missing name, bad email and an unknown service are rejected', async () => {
		expect((await createWebsiteAppointment({ ...request, name: '' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, email: 'nope' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, service: 'Hair transplant' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, phone: 'call me' })).status).toBe(422);
	});

	test('on a read-only host the form is told to use email instead', async () => {
		vi.stubEnv('VERCEL', '1');
		expect((await createWebsiteAppointment(request)).status).toBe(503);
	});
});

describe('Bangla versions', () => {
	test('saving Bangla stores it beside the English and changes nothing else', async () => {
		const before = (await listRecords('reviews'))[0]!;
		const result = await updateRecord('reviews', before.id, { quote: 'নতুন মতামত।', name: 'নতুন নাম', role: 'রোগী' }, 'bn');
		expect(result.status).toBe(200);
		const after = (await listRecords('reviews')).find((item) => item.id === before.id)!;
		expect(after.bn).toEqual({ quote: 'নতুন মতামত।', name: 'নতুন নাম', role: 'রোগী' });
		expect(after.quote).toBe(before.quote);
		expect(after.name).toBe(before.name);
	});

	test('editing the English later keeps the saved Bangla', async () => {
		const [first] = await listRecords('reviews');
		await updateRecord('reviews', first!.id, { quote: 'মতামত', name: 'নাম', role: 'রোগী' }, 'bn');
		await updateRecord('reviews', first!.id, { quote: 'Changed English quote.', name: first!.name, role: first!.role, rating: '5' });
		const after = (await listRecords('reviews')).find((item) => item.id === first!.id)!;
		expect(after.quote).toBe('Changed English quote.');
		expect(after.bn).toMatchObject({ name: 'নাম' });
	});

	test('a half-empty Bangla form is saved: empty text simply stays English', async () => {
		const [first] = await listRecords('reviews');
		const result = await updateRecord('reviews', first!.id, { quote: 'শুধু মতামত', name: '', role: '' }, 'bn');
		expect(result.status).toBe(200);
		expect(((await listRecords('reviews')).find((i) => i.id === first!.id)!.bn as { name: string }).name).toBe('');
	});

	test('a blog post gets its full Bangla headline from the two parts', async () => {
		const [post] = await listRecords('blog');
		await updateRecord('blog', post!.id, { titleLead: 'শিরোনাম:', titleRest: 'বাকি অংশ', intro: 'ভূমিকা' }, 'bn');
		const saved = (await listRecords('blog')).find((i) => i.id === post!.id)!;
		expect((saved.bn as { title: string }).title).toBe('শিরোনাম: বাকি অংশ');
	});

	test('a field that is the same in both languages (a rating) saved from the Bangla tab changes the record itself', async () => {
		const [review] = await listRecords('reviews');
		const result = await updateRecord('reviews', review!.id, { quote: 'ভালো চিকিৎসা', name: 'রোগী', role: '', rating: '3' }, 'bn');
		expect(result.status).toBe(200);
		const saved = (await listRecords('reviews')).find((i) => i.id === review!.id)! as unknown as { rating: string; quote: string; bn: Record<string, unknown> };
		expect(saved.rating).toBe('3.0');
		expect(saved.quote).toBe((review as unknown as { quote: string }).quote);
		expect(saved.bn).toMatchObject({ quote: 'ভালো চিকিৎসা' });
		expect('rating' in saved.bn).toBe(false);
		// A decimal is refused, from either tab.
		expect((await updateRecord('reviews', review!.id, { rating: '4.5' }, 'bn')).status).toBe(422);
	});

	test('a fee plan keeps its "/visit" and "/ভিজিট" now that the form no longer shows them', async () => {
		const plans = await listRecords('fees');
		const plan = plans.find((item) => item.id === 'basic')! as unknown as { id: string; period: string; bn?: { period?: string } };
		await updateRecord('fees', plan.id, { name: 'সাধারণ পরামর্শ' }, 'bn');
		const saved = (await listRecords('fees')).find((item) => item.id === plan.id)! as unknown as { period: string; bn: { period: string; name: string; includesLabel: string } };
		expect(saved.period).toBe(plan.period);
		expect(saved.bn.period).toBe(plan.bn?.period ?? '/ভিজিট');
		expect(saved.bn.name).toBe('সাধারণ পরামর্শ');
		expect(saved.bn.includesLabel).toBe('যা যা থাকছে:');
	});

	test('a shared field the Bangla save does not send is left as it is', async () => {
		const [review] = await listRecords('reviews');
		await updateRecord('reviews', review!.id, { quote: 'শুধু লেখা' }, 'bn');
		const saved = (await listRecords('reviews')).find((i) => i.id === review!.id)! as unknown as { rating: string };
		expect(saved.rating).toBe((review as unknown as { rating: string }).rating);
	});

	test('the Bangla tab does not repeat the fields that are the same in both languages: a schedule sent with it changes nothing', async () => {
		const [chamber] = await listRecords('chambers');
		const days = Object.fromEntries(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map((day) => [day, false]));
		const result = await updateRecord('chambers', chamber!.id, { name: 'চেম্বার', schedule: { days, from: '10:00', to: '17:00' } }, 'bn');
		expect(result.status).toBe(200);
		const saved = (await listRecords('chambers')).find((item) => item.id === chamber!.id)! as unknown as { schedule: unknown; bn: { name: string } };
		expect(saved.schedule).toEqual((chamber as unknown as { schedule: unknown }).schedule);
		expect(saved.bn.name).toBe('চেম্বার');
	});

	test('private records have no Bangla version', async () => {
		const [appointment] = await listRecords('appointments');
		const result = await updateRecord('appointments', appointment!.id, { patient: 'x' }, 'bn');
		expect(result.status).toBe(400);
	});

	test('an unknown language is refused', async () => {
		const [first] = await listRecords('reviews');
		expect((await updateRecord('reviews', first!.id, {}, 'fr' as never)).status).toBe(400);
	});

	test('the clinic address and hours can be written in Bangla, and the English save keeps them', async () => {
		const clinic = await readFresh<Record<string, unknown>>('clinic');
		const bn = await saveClinicSettings({ location: ['ঢাকা'], hours: [{ days: 'শনি', hours: 'সকাল ১০টা' }], schedule: [] }, 'bn');
		expect(bn.status).toBe(200);
		await saveClinicSettings({ ...clinicToForm(clinic as never), phone: '+1 555 000 1111' });
		const saved = await readFresh<{ phone: string; bn: { location: string[] } }>('clinic');
		expect(saved.phone).toBe('+1 555 000 1111');
		expect(saved.bn.location).toEqual(['ঢাকা']);
	});

	test('on a read-only host the Bangla save is refused like every other save', async () => {
		vi.stubEnv('VERCEL', '1');
		const [first] = await listRecords('reviews');
		expect((await updateRecord('reviews', first!.id, { quote: 'x', name: 'y', role: 'z' }, 'bn')).status).toBe(403);
	});
});
