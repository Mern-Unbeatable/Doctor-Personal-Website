import { describe, expect, test } from 'vitest';
import {
	ABOUT_CTA,
	ABOUT_DESCRIPTION,
	ABOUT_HEADING,
	ABOUT_IMAGE,
	ABOUT_LAYOUT,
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
		expect(ABOUT_LAYOUT.minLaptop).toBe('min-[1020px]');
	});
});
