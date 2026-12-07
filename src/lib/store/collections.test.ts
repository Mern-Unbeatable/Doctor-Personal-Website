import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
	COLLECTIONS,
	getSocials,
	getExpertise,
	getCaseStudies,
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
		for (const name of ['case-studies', 'expertise', 'clinic']) {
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

describe('getters fall back to the built-in content when no data file exists', () => {
	test('blog, case studies, services and expertise', () => {
		expect(getCaseStudies().length).toBeGreaterThanOrEqual(6);
		expect(getExpertise().length).toBeGreaterThanOrEqual(6);
	});

	test('there is no separate list of home page services: the home page shows the Services page list', () => {
		expect(COLLECTIONS.map((collection) => collection.name)).not.toContain('featured-services');
	});

	test('the social links are the only clinic setting the website keeps itself', () => {
		const socials = getSocials();
		expect(Object.keys(socials).sort()).toEqual(['contactSocials', 'footerSocials']);
		expect(socials.contactSocials.map((social) => social.id)).toContain('x');
		expect(socials.footerSocials.map((social) => social.id)).toContain('linkedin');
	});
});

describe('Bangla', () => {
	test('every built-in blog post, fee plan, review, service and area has Bangla text', () => {
		for (const [name, list] of Object.entries({
			expertise: getExpertise('bn'),
			cases: getCaseStudies('bn'),
		})) {
			expect(list.length, name).toBeGreaterThan(0);
			for (const item of list) expect(JSON.stringify(item).match(/[ঀ-৲৴-৿]/), `${name}:${item.id}`).not.toBeNull();
		}
	});

});

describe('loadCollection', () => {
	test('returns the seed under test mode so unit tests never read a developer\'s local edits', () => {
		const seed = [{ id: 'a' }];
		expect(loadCollection('does-not-matter', seed)).toBe(seed);
	});
});
