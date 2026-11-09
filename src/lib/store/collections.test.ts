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
	getFeaturedServices,
	getFeePlans,
	getReviews,
	getServices,
	getCaseStudies,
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

describe('private data is never bundled into the website', () => {
	test('the website data glob excludes every private collection file', () => {
		const source = readFileSync('src/lib/store/collections.ts', 'utf8');
		const privateFiles = COLLECTIONS.filter((c) => c.visibility === 'private').map((c) => c.file);
		expect(privateFiles.length).toBeGreaterThan(0);
		for (const file of privateFiles) expect(source, file).toContain(`'!/data/${file}'`);
	});

	test('the private files are also ignored by git', () => {
		const ignore = readFileSync('.gitignore', 'utf8');
		for (const c of COLLECTIONS.filter((x) => x.visibility === 'private')) expect(ignore, c.file).toContain(`data/${c.file}`);
	});
});

describe('getters fall back to the built-in content when no data file exists', () => {
	test('blog, case studies, services, expertise, fees, reviews and faq', () => {
		expect(getBlogPosts()).toBe(BLOG_POSTS);
		expect(getCaseStudies().length).toBeGreaterThanOrEqual(6);
		expect(getServices().length).toBe(6);
		expect(getExpertise().length).toBeGreaterThanOrEqual(6);
		expect(getFeePlans().length).toBe(3);
		expect(getReviews().length).toBeGreaterThanOrEqual(3);
		expect(getFaqItems()).toBe(FAQ_PAGE_ITEMS);
	});

	test('the booking dropdown is built from the featured services', () => {
		expect(getServiceOptions()).toEqual(getFeaturedServices().map((s) => s.title));
		expect(getServiceOptions()).toContain('General Medicine Consultation');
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

describe('loadCollection', () => {
	test('returns the seed under test mode so unit tests never read a developer\'s local edits', () => {
		const seed = [{ id: 'a' }];
		expect(loadCollection('does-not-matter', seed)).toBe(seed);
	});
});
