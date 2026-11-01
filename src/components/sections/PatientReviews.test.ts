import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { PATIENT_REVIEWS, REVIEWS_HEADING, REVIEWS_LAYOUT } from '../../lib/reviews/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'PatientReviews.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'PatientReviews.astro'), 'utf8');

describe('PatientReviews section', () => {
	test('is Svelte + Tailwind wired through Astro with client load', () => {
		expect(wrapper).toContain("import PatientReviews from './PatientReviews.svelte'");
		expect(wrapper).toContain('client:load');
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma review carousel', () => {
		expect(source).toContain('id={REVIEWS_LAYOUT.sectionId}');
		expect(source).toContain('REVIEWS_HEADING');
		expect(source).toContain('PATIENT_REVIEWS');
		expect(source).toContain('bg-feature');
		expect(source).toContain('scrollByCard');
		expect(source).toContain('data-review-card');
		expect(REVIEWS_HEADING.line1).toBe('My Patient');
		expect(PATIENT_REVIEWS.length).toBeGreaterThanOrEqual(3);
		expect(REVIEWS_LAYOUT.sectionId).toBe('reviews');
	});
});
