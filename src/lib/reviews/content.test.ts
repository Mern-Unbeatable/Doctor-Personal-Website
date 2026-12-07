import { describe, expect, test } from 'vitest';
import { REVIEWS_HEADING, REVIEWS_LAYOUT } from './content';

describe('reviews content', () => {
	test('exposes Figma heading', () => {
		expect(REVIEWS_HEADING.line1).toBe('My Patient');
		expect(REVIEWS_HEADING.line2).toBe('Review');
	});

	test('exposes section landmarks', () => {
		expect(REVIEWS_LAYOUT.sectionId).toBe('reviews');
		expect(REVIEWS_LAYOUT.headingId).toBe('reviews-heading');
	});
});
