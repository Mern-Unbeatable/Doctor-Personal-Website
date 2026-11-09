import { existsSync, statSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
	EDUCATION_CREDENTIALS_HEADING,
	EDUCATION_CREDENTIALS_IMAGE,
	EDUCATION_CREDENTIALS_INTRO,
	EDUCATION_CREDENTIALS_ITEMS,
	EDUCATION_CREDENTIALS_LAYOUT,
} from './content';

describe('education credentials content', () => {
	test('exposes Figma heading', () => {
		expect(EDUCATION_CREDENTIALS_HEADING).toBe('Education & Credentials');
	});

	test('has a lead-in sentence introducing the list', () => {
		expect(EDUCATION_CREDENTIALS_INTRO.length).toBeGreaterThan(80);
		expect(EDUCATION_CREDENTIALS_INTRO).toMatch(/.$/);
	});

	test('lists six credential lines, original four first', () => {
		expect(EDUCATION_CREDENTIALS_ITEMS).toEqual([
			'Doctor of Medicine (MD)',
			'Residency in Internal Medicine',
			'Board Certified in Internal Medicine',
			'Adult primary & chronic care',
			'Continuing medical education in diabetes and hypertension care',
			'Member of national and regional medical associations',
		]);
	});

	test('points the graduation photo to the public asset', () => {
		expect(EDUCATION_CREDENTIALS_IMAGE.src).toBe('/assets/education-certified.webp');
		expect(EDUCATION_CREDENTIALS_IMAGE.alt.length).toBeGreaterThan(20);
	});

	test('declares the photo as the square it really is', () => {
		expect(EDUCATION_CREDENTIALS_IMAGE.width).toBe(EDUCATION_CREDENTIALS_IMAGE.height);
	});

	test('the served file is a light WebP and the raw JPG is not shipped', () => {
		const file = `public${EDUCATION_CREDENTIALS_IMAGE.src}`;
		expect(existsSync(file), file).toBe(true);
		expect(statSync(file).size).toBeLessThan(300_000);
		expect(existsSync('public/assets/education-certified.jpg')).toBe(false);
	});

	test('exposes landmark ids', () => {
		expect(EDUCATION_CREDENTIALS_LAYOUT.sectionId).toBe('education-credentials');
		expect(EDUCATION_CREDENTIALS_LAYOUT.headingId).toBe('education-credentials-heading');
	});
});
