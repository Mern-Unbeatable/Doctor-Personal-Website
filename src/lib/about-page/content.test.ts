import { describe, expect, test } from 'vitest';
import {
	ABOUT_PAGE_IMAGE,
	ABOUT_PAGE_INTRO,
	ABOUT_PAGE_LAYOUT,
	ABOUT_PAGE_TITLE,
} from './content';

describe('about page content', () => {
	test('exposes Figma page hero title', () => {
		expect(ABOUT_PAGE_TITLE).toBe('About');
	});

	test('intro names Dr. Kamrul and Internal Medicine focus', () => {
		expect(ABOUT_PAGE_INTRO).toContain('Dr. Kamrul');
		expect(ABOUT_PAGE_INTRO).toContain('Internal Medicine');
		expect(ABOUT_PAGE_INTRO.length).toBeGreaterThan(120);
	});

	test('points the hero photo to the public about asset', () => {
		expect(ABOUT_PAGE_IMAGE.src).toBe('/assets/about.webp');
		expect(ABOUT_PAGE_IMAGE.alt.length).toBeGreaterThan(0);
		expect(ABOUT_PAGE_IMAGE.width).toBeGreaterThan(ABOUT_PAGE_IMAGE.height);
	});

	test('exposes landmark ids', () => {
		expect(ABOUT_PAGE_LAYOUT.sectionId).toBe('about-hero');
		expect(ABOUT_PAGE_LAYOUT.headingId).toBe('about-page-heading');
	});
});
