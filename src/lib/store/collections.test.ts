import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { BLOG_POSTS } from '../blog/content';
import { FAQ_PAGE_ITEMS } from '../faq/content';
import {
	COLLECTIONS,
	getBlogPosts,
	getClinic,
	getExpertise,
	getFaqItems,
	getFeePlans,
	getReviews,
	getServices,
	getCaseStudies,
	getChambers,
	getOnlineConsultation,
	getServiceChoices,
	getServiceOptions,
	loadCollection,
} from './collections';

describe('collection registry', () => {
	test('every collection has a unique name and file', () => {
		const names = COLLECTIONS.map((c) => c.name);
		expect(new Set(names).size).toBe(names.length);
		for (const collection of COLLECTIONS) {
			expect(collection.file).toBe(`${collection.name}.json`);
			expect(['public', 'private']).toContain(collection.visibility);
		}
	});

	test('patient and appointment records are private; website content is public', () => {
		const byName = Object.fromEntries(COLLECTIONS.map((c) => [c.name, c.visibility]));
		expect(byName.appointments).toBe('private');
		expect(byName.patients).toBe('private');
		for (const name of ['blog', 'case-studies', 'services', 'expertise', 'fees', 'reviews', 'faq', 'clinic']) {
			expect(byName[name], name).toBe('public');
		}
	});
});

describe('private data stays out of the website', () => {
	test('private records are git-ignored', () => {
		const ignore = readFileSync('.gitignore', 'utf8');
		for (const c of COLLECTIONS.filter((x) => x.visibility === 'private')) expect(ignore, c.file).toContain(`data/${c.file}`);
	});
});

describe('chambers and the online video consultation', () => {
	test('chambers are a public collection and fall back to the built-in ones', () => {
		expect(COLLECTIONS.find((c) => c.name === 'chambers')?.visibility).toBe('public');
		expect(getChambers().map((c) => c.id)).toEqual(['popular-clinic', 'city-care']);
		expect(getChambers().some((c) => 'bn' in c)).toBe(false);
	});

	test('in Bangla a chamber has its Bangla name and address and keeps its fee and hours', () => {
		const [first] = getChambers('bn');
		expect(first?.name).toMatch(/[ঀ-৲৴-৿]/);
		expect(first?.address).toMatch(/[ঀ-৲৴-৿]/);
		expect(first?.offlineFee).toBe(getChambers()[0]!.offlineFee);
		expect(first?.schedule).toEqual(getChambers()[0]!.schedule);
	});

	test('the online consultation has a fee and hours of its own', () => {
		const online = getOnlineConsultation();
		expect(online.fee).toBe('৳600');
		expect(online.schedule.days.length).toBeGreaterThan(0);
		expect(online.schedule.from < online.schedule.to).toBe(true);
	});
});

describe('getters fall back to the built-in content when no data file exists', () => {
	test('blog, case studies, services, expertise, fees, reviews and faq', () => {
		expect(getBlogPosts().map((p) => p.id)).toEqual(BLOG_POSTS.map((p) => p.id));
		expect(getBlogPosts().some((p) => 'bn' in p)).toBe(false);
		expect(getCaseStudies().length).toBeGreaterThanOrEqual(6);
		expect(getServices().length).toBe(6);
		expect(getExpertise().length).toBeGreaterThanOrEqual(6);
		expect(getFeePlans().length).toBe(6);
		expect(getReviews().length).toBeGreaterThanOrEqual(3);
		expect(getFaqItems().map((f) => f.question)).toEqual(FAQ_PAGE_ITEMS.map((f) => f.question));
	});

	test('the booking dropdown is built from the services of the Services page', () => {
		expect(getServiceOptions()).toEqual(getServices().map((s) => s.title));
		expect(getServiceOptions()).toContain('General Medicine Consultation');
	});

	test('there is no separate list of home page services: the home page shows the Services page list', () => {
		expect(COLLECTIONS.map((collection) => collection.name)).not.toContain('featured-services');
		expect(COLLECTIONS.map((collection) => collection.name)).toContain('services');
	});

	test('clinic settings carry contact details, hours, socials and the appointment schedule', () => {
		const clinic = getClinic();
		expect(clinic.email).toContain('@');
		expect(clinic.phone.length).toBeGreaterThan(5);
		expect(clinic.hours.length).toBeGreaterThan(0);
		expect(clinic.schedule.length).toBeGreaterThan(0);
		expect(clinic.contactSocials.map((s) => s.id)).toContain('x');
		expect(clinic.footerSocials.map((s) => s.id)).toContain('linkedin');
	});
});

describe('Bangla', () => {
	test('every built-in blog post, FAQ, fee plan, review, service and area has Bangla text', () => {
		for (const [name, list] of Object.entries({
			blog: getBlogPosts('bn'),
			faq: getFaqItems('bn'),
			fees: getFeePlans('bn'),
			reviews: getReviews('bn'),
			services: getServices('bn'),
			expertise: getExpertise('bn'),
			cases: getCaseStudies('bn'),
		})) {
			expect(list.length, name).toBeGreaterThan(0);
			for (const item of list) expect(JSON.stringify(item).match(/[ঀ-৲৴-৿]/), `${name}:${item.id}`).not.toBeNull();
		}
	});

	test('Bangla links point at /bn and the English links are untouched', () => {
		expect(getBlogPosts('bn')[0]!.href.startsWith('/bn/blog/')).toBe(true);
		expect(getBlogPosts('en')[0]!.href.startsWith('/blog/')).toBe(true);
	});

	test('the booking dropdown keeps the English name as its value and shows the visitor language as the label', () => {
		const english = getServiceChoices('en');
		const bangla = getServiceChoices('bn');
		expect(bangla.map((c) => c.value)).toEqual(english.map((c) => c.value));
		expect(english.every((c) => c.value === c.label)).toBe(true);
		expect(bangla.every((c) => /[ঀ-৲৴-৿]/.test(c.label))).toBe(true);
	});

	test('the clinic opening hours are written out in Bangla, and the phone and email are not changed', () => {
		const en = getClinic('en');
		const bn = getClinic('bn');
		expect(bn.hours[0]!.hours).toContain('সকাল');
		expect(bn.email).toBe(en.email);
		expect(bn.phone).toBe(en.phone);
		expect('bn' in en).toBe(false);
	});
});

describe('loadCollection', () => {
	test('returns the seed under test mode so unit tests never read a developer\'s local edits', () => {
		const seed = [{ id: 'a' }];
		expect(loadCollection('does-not-matter', seed)).toBe(seed);
	});
});
