import { describe, expect, test } from 'vitest';
import { ABOUT_EXPERTISE_HEADING, ABOUT_EXPERTISE_INTRO, ABOUT_EXPERTISE_ITEMS, ABOUT_PAGE_INTRO, ABOUT_PAGE_INTRO_MORE, ABOUT_PAGE_TITLE } from './content';
import { EDUCATION_CREDENTIALS_HEADING, EDUCATION_CREDENTIALS_ITEMS } from '../education-credentials/content';
import { TREATMENT_APPROACH_HEADING, TREATMENT_APPROACH_PARAGRAPHS } from '../treatment-approach/content';
import { WHY_CHOOSE_CAPTION, WHY_CHOOSE_FEATURES, WHY_CHOOSE_HEADING } from '../why-choose/content';
import { getAbout } from '../store/collections';
import { aboutContent } from './page';

const BANGLA = /[ঀ-৲৴-৿]/;

describe('the About page content that the doctor can edit', () => {
	test('English starts exactly as the page was written: nothing on the site changes', () => {
		const about = aboutContent(getAbout('en'));
		expect(about.ABOUT_PAGE_TITLE).toBe(ABOUT_PAGE_TITLE);
		expect(about.ABOUT_PAGE_INTRO).toBe(ABOUT_PAGE_INTRO);
		expect(about.ABOUT_PAGE_INTRO_MORE).toBe(ABOUT_PAGE_INTRO_MORE);
		expect(about.EDUCATION_CREDENTIALS_HEADING).toBe(EDUCATION_CREDENTIALS_HEADING);
		expect(about.EDUCATION_CREDENTIALS_ITEMS).toEqual([...EDUCATION_CREDENTIALS_ITEMS]);
		expect(about.ABOUT_EXPERTISE_HEADING).toBe(ABOUT_EXPERTISE_HEADING);
		expect(about.ABOUT_EXPERTISE_INTRO).toBe(ABOUT_EXPERTISE_INTRO);
		expect(about.ABOUT_EXPERTISE_ITEMS).toEqual([...ABOUT_EXPERTISE_ITEMS]);
		expect(about.WHY_CHOOSE_HEADING).toBe(WHY_CHOOSE_HEADING);
		expect(about.WHY_CHOOSE_CAPTION).toEqual(WHY_CHOOSE_CAPTION);
		expect(about.WHY_CHOOSE_FEATURES.map(({ icon, title, body }) => ({ icon, title, body }))).toEqual(WHY_CHOOSE_FEATURES.map(({ icon, title, body }) => ({ icon, title, body })));
		expect(about.TREATMENT_APPROACH_HEADING).toBe(TREATMENT_APPROACH_HEADING);
		expect(about.TREATMENT_APPROACH_PARAGRAPHS).toEqual([...TREATMENT_APPROACH_PARAGRAPHS]);
	});

	test('every section has its picture where it had one, with a description for screen readers', () => {
		const about = aboutContent(getAbout('en'));
		for (const image of [about.ABOUT_PAGE_IMAGE, about.EDUCATION_CREDENTIALS_IMAGE, about.ABOUT_EXPERTISE_IMAGE]) {
			expect(image.src).toMatch(/^\/assets\//);
			expect(image.alt.length).toBeGreaterThan(10);
			expect(image.width).toBeGreaterThan(0);
			expect(image.height).toBeGreaterThan(0);
		}
	});

	test('Bangla has every text in Bangla, with the same number of list items and cards', () => {
		const en = aboutContent(getAbout('en'));
		const bn = aboutContent(getAbout('bn'));
		const single = [bn.ABOUT_PAGE_TITLE, bn.ABOUT_PAGE_INTRO, bn.ABOUT_PAGE_INTRO_MORE, bn.EDUCATION_CREDENTIALS_HEADING, bn.EDUCATION_CREDENTIALS_INTRO, bn.ABOUT_EXPERTISE_HEADING, bn.ABOUT_EXPERTISE_INTRO, bn.WHY_CHOOSE_HEADING, bn.WHY_CHOOSE_CAPTION.line1, bn.WHY_CHOOSE_CAPTION.line2, bn.TREATMENT_APPROACH_HEADING, bn.ABOUT_PAGE_IMAGE.alt, bn.EDUCATION_CREDENTIALS_IMAGE.alt, bn.ABOUT_EXPERTISE_IMAGE.alt];
		for (const text of single) expect(text).toMatch(BANGLA);
		for (const list of [bn.EDUCATION_CREDENTIALS_ITEMS, bn.ABOUT_EXPERTISE_ITEMS, bn.TREATMENT_APPROACH_PARAGRAPHS]) for (const text of list) expect(text).toMatch(BANGLA);
		expect(bn.EDUCATION_CREDENTIALS_ITEMS).toHaveLength(en.EDUCATION_CREDENTIALS_ITEMS.length);
		expect(bn.ABOUT_EXPERTISE_ITEMS).toHaveLength(en.ABOUT_EXPERTISE_ITEMS.length);
		expect(bn.TREATMENT_APPROACH_PARAGRAPHS).toHaveLength(en.TREATMENT_APPROACH_PARAGRAPHS.length);
		expect(bn.WHY_CHOOSE_FEATURES).toHaveLength(en.WHY_CHOOSE_FEATURES.length);
		for (const feature of bn.WHY_CHOOSE_FEATURES) {
			expect(feature.title).toMatch(BANGLA);
			expect(feature.body).toMatch(BANGLA);
		}
	});

	test('the online card has its own title, hint and (optional) photo, in both languages', () => {
		const en = aboutContent(getAbout('en'));
		const bn = aboutContent(getAbout('bn'));
		expect(en.ABOUT_CHAMBERS_ONLINE.title).toBe('Online video consultation');
		expect(en.ABOUT_CHAMBERS_ONLINE.hint).toBe('From home, by video call');
		expect(en.ABOUT_CHAMBERS_ONLINE.image.src).toBe('');
		expect(bn.ABOUT_CHAMBERS_ONLINE.title).toMatch(BANGLA);
		expect(bn.ABOUT_CHAMBERS_ONLINE.hint).toMatch(BANGLA);
	});

	test('a picture and an icon stay the same in Bangla', () => {
		const en = aboutContent(getAbout('en'));
		const bn = aboutContent(getAbout('bn'));
		expect(bn.ABOUT_PAGE_IMAGE.src).toBe(en.ABOUT_PAGE_IMAGE.src);
		expect(bn.WHY_CHOOSE_FEATURES.map((feature) => feature.icon)).toEqual(en.WHY_CHOOSE_FEATURES.map((feature) => feature.icon));
	});
});
