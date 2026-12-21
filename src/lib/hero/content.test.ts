import { describe, expect, test } from 'vitest';
import {
	HERO_CREDENTIALS,
	HERO_IMAGE,
	HERO_PRIMARY_CTA,
	HERO_STATS,
	HERO_TEST_LONG_NAME,
	HERO_TITLE,
} from './content';

describe('hero content', () => {
	test('exposes Figma title and credentials', () => {
		expect(HERO_TITLE).toBe(HERO_TEST_LONG_NAME ? 'Meet Dr. Md. Ridoy Hasan Kamrul' : 'Meet Dr. Alif');
		expect(HERO_CREDENTIALS).toBe('MBBS, FCPS (Medicine)');
	});

	test('points the portrait to the public doctor asset', () => {
		expect(HERO_IMAGE.src).toBe('/assets/doctor.webp');
		expect(HERO_IMAGE.alt.length).toBeGreaterThan(20);
	});

	test('declares the portrait at its real 3:4 proportions', () => {
		expect(HERO_IMAGE.width / HERO_IMAGE.height).toBeCloseTo(1792 / 2400, 2);
	});

	test('defines appointment CTA', () => {
		expect(HERO_PRIMARY_CTA.label).toBe('Book Appointment');
		expect(HERO_PRIMARY_CTA.href).toBe('/book-appointment');
	});

	test('includes patient and experience stats', () => {
		expect(HERO_STATS).toHaveLength(2);
		expect(HERO_STATS[0]).toEqual({ value: '10k+', label: 'Satisfied Patients' });
		expect(HERO_STATS[1]).toEqual({ value: '10+', label: 'Years of Experience' });
	});
});
