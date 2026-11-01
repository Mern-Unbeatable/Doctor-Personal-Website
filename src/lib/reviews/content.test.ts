import { describe, expect, test } from 'vitest';
import { PATIENT_REVIEWS, REVIEWS_HEADING, REVIEWS_LAYOUT } from './content';

describe('reviews content', () => {
	test('exposes Figma heading', () => {
		expect(REVIEWS_HEADING.line1).toBe('My Patient');
		expect(REVIEWS_HEADING.line2).toBe('Review');
	});

	test('defines carousel reviews with ratings', () => {
		expect(PATIENT_REVIEWS.length).toBeGreaterThanOrEqual(3);
		expect(PATIENT_REVIEWS[0].name).toBe('Michael R.');
		expect(PATIENT_REVIEWS[0].rating).toBe('4.9');
		for (const review of PATIENT_REVIEWS) {
			expect(review.quote.length).toBeGreaterThan(20);
			expect(review.role).toBe('Patient');
		}
	});

	test('exposes section landmarks', () => {
		expect(REVIEWS_LAYOUT.sectionId).toBe('reviews');
		expect(REVIEWS_LAYOUT.headingId).toBe('reviews-heading');
	});
});
