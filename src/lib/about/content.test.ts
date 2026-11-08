import { describe, expect, test } from 'vitest';
import {
	ABOUT_CTA,
	ABOUT_DESCRIPTION,
	ABOUT_EXPERTISE_HEADING,
	ABOUT_EXPERTISE_IMAGE,
	ABOUT_EXPERTISE_ITEMS,
	ABOUT_EXPERTISE_LAYOUT,
	ABOUT_HEADING,
	ABOUT_IMAGE,
	ABOUT_LAYOUT,
	ABOUT_PAGE_IMAGE,
	ABOUT_PAGE_INTRO,
	ABOUT_PAGE_LAYOUT,
	ABOUT_PAGE_TITLE,
} from './content';

describe('about content', () => {
	test('exposes Figma section heading', () => {
		expect(ABOUT_HEADING).toBe('About');
	});

	test('matches Figma three-line body with Internal Medicine emphasis', () => {
		expect(ABOUT_DESCRIPTION.line1Prefix).toBe('Dr. Kamrul is an ');
		expect(ABOUT_DESCRIPTION.emphasis).toBe('Internal Medicine');
		expect(ABOUT_DESCRIPTION.line2).toBe('specialist skilled in diagnosing, treating,');
		expect(ABOUT_DESCRIPTION.line3).toBe('and preventing chronic diseases.');
	});

	test('points the care photo to the public about asset', () => {
		expect(ABOUT_IMAGE.src).toBe('/assets/about.webp');
		expect(ABOUT_IMAGE.alt.length).toBeGreaterThan(0);
		expect(ABOUT_IMAGE.width).toBeGreaterThan(ABOUT_IMAGE.height);
		expect(ABOUT_IMAGE.height).toBeGreaterThan(0);
	});

	test('defines More About Me CTA', () => {
		expect(ABOUT_CTA.label).toBe('More About Me');
		expect(ABOUT_CTA.href.length).toBeGreaterThan(0);
	});

	test('exposes named layout tokens instead of magic numbers', () => {
		expect(ABOUT_LAYOUT.sectionId).toBe('about');
		expect(ABOUT_LAYOUT.imageRadiusClass).toMatch(/rounded/);
	});
});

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

describe('about expertise content', () => {
	test('exposes Figma heading', () => {
		expect(ABOUT_EXPERTISE_HEADING).toBe('Areas of Expertise');
	});

	test('lists five expertise lines', () => {
		expect(ABOUT_EXPERTISE_ITEMS).toHaveLength(5);
		expect(ABOUT_EXPERTISE_ITEMS[0]).toContain('Chronic disease management');
		expect(ABOUT_EXPERTISE_ITEMS[4]).toContain('Patient-centered');
	});

	test('points the photo to the public asset', () => {
		expect(ABOUT_EXPERTISE_IMAGE.src).toBe('/assets/about-expertise.webp');
		expect(ABOUT_EXPERTISE_IMAGE.alt.length).toBeGreaterThan(0);
	});

	test('exposes landmark ids', () => {
		expect(ABOUT_EXPERTISE_LAYOUT.sectionId).toBe('about-expertise');
		expect(ABOUT_EXPERTISE_LAYOUT.headingId).toBe('about-expertise-heading');
	});
});
