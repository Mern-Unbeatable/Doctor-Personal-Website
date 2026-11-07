import { describe, expect, test } from 'vitest';
import {
	ABOUT_EXPERTISE_HEADING,
	ABOUT_EXPERTISE_IMAGE,
	ABOUT_EXPERTISE_ITEMS,
	ABOUT_EXPERTISE_LAYOUT,
} from './content';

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
