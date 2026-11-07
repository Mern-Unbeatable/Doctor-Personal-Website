import { describe, expect, test } from 'vitest';
import {
	EDUCATION_CREDENTIALS_HEADING,
	EDUCATION_CREDENTIALS_IMAGE,
	EDUCATION_CREDENTIALS_ITEMS,
	EDUCATION_CREDENTIALS_LAYOUT,
} from './content';

describe('education credentials content', () => {
	test('exposes Figma heading', () => {
		expect(EDUCATION_CREDENTIALS_HEADING).toBe('Education & Credentials');
	});

	test('lists four credential lines', () => {
		expect(EDUCATION_CREDENTIALS_ITEMS).toEqual([
			'Doctor of Medicine (MD)',
			'Residency in Internal Medicine',
			'Board Certified in Internal Medicine',
			'Adult primary & chronic care',
		]);
	});

	test('points the graduation photo to the public asset', () => {
		expect(EDUCATION_CREDENTIALS_IMAGE.src).toBe('/assets/education-credentials.webp');
		expect(EDUCATION_CREDENTIALS_IMAGE.alt.length).toBeGreaterThan(0);
	});

	test('exposes landmark ids', () => {
		expect(EDUCATION_CREDENTIALS_LAYOUT.sectionId).toBe('education-credentials');
		expect(EDUCATION_CREDENTIALS_LAYOUT.headingId).toBe('education-credentials-heading');
	});
});
