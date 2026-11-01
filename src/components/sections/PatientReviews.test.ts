import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { PATIENT_REVIEWS, REVIEWS_HEADING, REVIEWS_LAYOUT } from '../../lib/reviews/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'PatientReviews.astro'), 'utf8');

describe('PatientReviews section', () => {
	test('is Astro + Tailwind with vanilla carousel (no Svelte hydration)', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('client:load');
		expect(source).not.toContain('<style');
		expect(source).toContain('astro:page-load');
		expect(source).toContain('data-reviews-carousel');
	});

	test('renders Figma review carousel', () => {
		expect(source).toContain('REVIEWS_LAYOUT.sectionId');
		expect(source).toContain('REVIEWS_HEADING');
		expect(source).toContain('PATIENT_REVIEWS');
		expect(source).toContain('bg-feature');
		expect(source).toContain('data-review-card');
		expect(source).toContain('data-review-prev');
		expect(source).toContain('data-review-next');
		expect(REVIEWS_HEADING.line1).toBe('My Patient');
		expect(PATIENT_REVIEWS.length).toBeGreaterThanOrEqual(3);
		expect(REVIEWS_LAYOUT.sectionId).toBe('reviews');
	});
});
