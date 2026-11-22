import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import * as about from '../../about/content';
import * as book from '../../book-appointment/content';
import * as contact from '../../contact/content';
import * as education from '../../education-credentials/content';
import * as expertise from '../../expertise/content';
import * as faq from '../../faq/content';
import * as fees from '../../fees/content';
import * as footer from '../../footer/content';
import * as getInTouch from '../../get-in-touch/content';
import * as hero from '../../hero/content';
import * as notFound from '../../not-found/content';
import * as privacy from '../../privacy/content';
import * as terms from '../../terms/content';
import * as reviews from '../../reviews/content';
import * as services from '../../services/content';
import * as site from '../../site/nav';
import * as treatment from '../../treatment-approach/content';
import * as whyChoose from '../../why-choose/content';
import { SEEDS } from '../../store/collections';
import { UI_BN, UI_EN } from '../ui';
import { aboutBn, educationBn, getInTouchBn, heroBn, siteBn, treatmentBn, whyChooseBn } from './home';
import { bookBn, contactBn, expertiseBn as expertiseHeadingsBn, faqBn as faqHeadingsBn, feesBn as feesHeadingsBn, footerBn, notFoundBn, privacyBn, termsBn, reviewsBn as reviewsHeadingsBn, servicesBn as servicesHeadingsBn } from './pages';
import { clinicBn, RECORD_TRANSLATIONS } from './records';

const BANGLA = /[ঀ-৿]/;

/** Every text in a value, with the path it sits at. */
function texts(value: unknown, path = ''): { path: string; text: string }[] {
	if (typeof value === 'string') return [{ path, text: value }];
	if (Array.isArray(value)) return value.flatMap((item, index) => texts(item, `${path}[${index}]`));
	if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => texts(item, path ? `${path}.${key}` : key));
	return [];
}

/** Paths that exist in `base` but not in `over`, or an array longer than the English one. */
function strayPaths(base: unknown, over: unknown, path = ''): string[] {
	if (typeof over === 'string') return typeof base === 'string' ? [] : [path];
	if (Array.isArray(over)) {
		if (!Array.isArray(base)) return [path];
		if (over.length > base.length) return [`${path} (has ${over.length} items, English has ${base.length})`];
		return over.flatMap((item, index) => strayPaths(base[index], item, `${path}[${index}]`));
	}
	if (over && typeof over === 'object') {
		if (!base || typeof base !== 'object') return [path];
		return Object.entries(over).flatMap(([key, item]) => strayPaths((base as Record<string, unknown>)[key], item, path ? `${path}.${key}` : key));
	}
	return [];
}

const MODULES: [string, object, object][] = [
	['site', site, siteBn],
	['hero', hero, heroBn],
	['about', about, aboutBn],
	['why-choose', whyChoose, whyChooseBn],
	['treatment-approach', treatment, treatmentBn],
	['education-credentials', education, educationBn],
	['get-in-touch', getInTouch, getInTouchBn],
	['footer', footer, footerBn],
	['contact', contact, contactBn],
	['book-appointment', book, bookBn],
	['not-found', notFound, notFoundBn],
	['privacy (heading)', privacy, privacyBn],
	['terms (heading)', terms, termsBn],
	['services (home headings)', services, servicesHeadingsBn],
	['fees (headings)', fees, feesHeadingsBn],
	['reviews (heading)', reviews, reviewsHeadingsBn],
	['faq (headings)', faq, faqHeadingsBn],
	['expertise (headings)', expertise, expertiseHeadingsBn],
];

describe('the interface texts', () => {
	const shape = (value: unknown): unknown =>
		value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value;

	test('Bangla has exactly the same keys as English, so no text can go missing', () => {
		expect(shape(UI_BN)).toEqual(shape(UI_EN));
	});

	test('every Bangla text is written in Bangla and none is empty', () => {
		for (const { path, text } of texts(UI_BN)) {
			expect(text.trim(), path).not.toBe('');
			expect(BANGLA.test(text), path).toBe(true);
		}
	});

	test('page titles keep the "title | name" pattern in both languages', () => {
		for (const ui of [UI_EN, UI_BN]) {
			for (const [key, page] of Object.entries(ui.pages)) {
				if (key !== 'home') expect(page.title.endsWith(` | ${ui.siteName}`), key).toBe(true);
			}
		}
	});
});

describe('Bangla for the static pages', () => {
	for (const [name, base, over] of MODULES) {
		test(`${name}: only translates things that exist in English`, () => {
			expect(strayPaths(base, over)).toEqual([]);
		});

		test(`${name}: every translated text is Bangla`, () => {
			for (const { path, text } of texts(over)) expect(BANGLA.test(text), `${name}.${path}: ${text}`).toBe(true);
		});
	}

	test('the contact credentials stay as they are (they are not translated)', () => {
		expect(texts(heroBn).some((t) => t.path === 'HERO_CREDENTIALS')).toBe(false);
	});
});

describe('Bangla for the items that ship with the site', () => {
	const COLLECTION_OF: Record<string, keyof typeof RECORD_TRANSLATIONS> = {
		blog: 'blog',
		'case-studies': 'case-studies',
		services: 'services',
		'featured-services': 'featured-services',
		expertise: 'expertise',
		fees: 'fees',
		reviews: 'reviews',
		faq: 'faq',
		videos: 'videos',
	};

	for (const [seedName, key] of Object.entries(COLLECTION_OF)) {
		test(`${seedName}: every item has a Bangla title, and no translation belongs to a missing item`, () => {
			const items = (SEEDS[seedName] as { id: string }[]).map((item) => item.id);
			const translated = Object.keys(RECORD_TRANSLATIONS[key]);
			expect(translated.filter((id) => !items.includes(id)), 'translation for an item that does not exist').toEqual([]);
			expect(items.filter((id) => !translated.includes(id)), 'item without Bangla').toEqual([]);
		});

		test(`${seedName}: only translates things that exist in English, and it is Bangla`, () => {
			const items = SEEDS[seedName] as { id: string }[];
			for (const item of items) {
				const bn = (RECORD_TRANSLATIONS[key] as Record<string, unknown>)[item.id];
				expect(strayPaths(item, bn), item.id).toEqual([]);
				for (const { path, text } of texts(bn)) expect(BANGLA.test(text), `${item.id}.${path}`).toBe(true);
			}
		});
	}

	test('the clinic opening hours and address are translated', () => {
		expect(texts(clinicBn).length).toBeGreaterThan(5);
		for (const { path, text } of texts(clinicBn)) expect(BANGLA.test(text), path).toBe(true);
	});
});

describe('spelling and punctuation rules (Bangla Academy)', () => {
	const everything = [
		...MODULES.flatMap(([name, , over]) => texts(over).map((t) => ({ ...t, path: `${name}.${t.path}` }))),
		...texts(UI_BN).map((t) => ({ ...t, path: `ui.${t.path}` })),
		...texts(RECORD_TRANSLATIONS).map((t) => ({ ...t, path: `records.${t.path}` })),
		...texts(clinicBn).map((t) => ({ ...t, path: `clinic.${t.path}` })),
	];

	test('there is a lot of text to check', () => {
		expect(everything.length).toBeGreaterThan(300);
	});

	test('no zero-width joiners: the hosh-chihno is left out where no confusion can arise (e.g. হৃদরোগ)', () => {
		for (const { path, text } of everything) expect(/[‌‍]/.test(text), path).toBe(false);
	});

	test('no double spaces, no spaces at either end', () => {
		for (const { path, text } of everything) {
			// A sentence broken into parts (…Prefix) keeps the space that joins it to the next part.
			if (!path.endsWith('Prefix')) expect(text, path).toBe(text.trim());
			expect(text.includes('  '), path).toBe(false);
		}
	});

	test('a full sentence ends with the Bangla danda, or a question mark', () => {
		for (const { path, text } of everything) {
			// Image descriptions and list items are phrases, not sentences (the English list items have no full stop either).
			if (text.length < 70 || !BANGLA.test(text) || path.endsWith('.alt') || /\.(items|features|includes)\[\d+\](\.body)?$/.test(path)) continue;
			// a line that introduces a list ends with a colon, like the English
			expect(/[।?!:]$/.test(text), `${path}: ${text.slice(-20)}`).toBe(true);
		}
	});

	test('no English full stop at the end of a Bangla sentence', () => {
		for (const { path, text } of everything) {
			if (text.length < 70) continue;
			expect(text.endsWith('.'), path).toBe(false);
		}
	});

	test('the doctor is always written ডা. টমাস (never Dr. or ডাঃ)', () => {
		for (const { path, text } of everything) {
			expect(/\bDr\.?\s/.test(text), path).toBe(false);
			expect(text.includes('ডাঃ'), path).toBe(false);
		}
	});

	test('the word for "heart disease" is spelled the same way everywhere', () => {
		for (const { path, text } of everything) expect(text.includes('হৃদ্রোগ'), path).toBe(false);
	});
});

describe('no long dashes in the website text', () => {
	/** Source files that hold text visitors read: the content modules, the translations and the page components. */
	function sourceFiles(dir: string): string[] {
		return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) return entry.name === 'dashboard' ? [] : sourceFiles(full);
			return /\.(ts|astro|svelte)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
		});
	}

	test('neither English nor Bangla uses an em dash or an en dash (it reads like machine-written text)', () => {
		const files = [...sourceFiles('src/lib'), ...sourceFiles('src/components'), ...sourceFiles('src/pages')].filter(
			(file) => !file.includes(`${path.sep}dashboard${path.sep}`),
		);
		expect(files.length).toBeGreaterThan(50);
		const offenders = files.filter((file) => /[\u2013\u2014]/.test(readFileSync(file, 'utf8')));
		expect(offenders).toEqual([]);
	});
});
