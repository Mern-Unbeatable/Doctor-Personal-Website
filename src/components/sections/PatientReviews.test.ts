import { SECTION_HEADING } from '../../lib/ui/classes';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { REVIEWS_HEADING, REVIEWS_LAYOUT, type PatientReview } from '../../lib/reviews/content';

/** The reviews come from the backend; the page is given these instead (see the `items` prop). */
const PATIENT_REVIEWS: PatientReview[] = [
	{ id: 'r1', quote: 'Dr. Thomas took the time to listen and explain my condition clearly. I felt confident and well cared for.', name: 'Michael R.', role: 'Patient', rating: '4.9' },
	{ id: 'r2', quote: 'The checkup was thorough, and my questions were answered without any rush at all.', name: 'Priya N.', role: 'Patient', rating: '5.0' },
	{ id: 'r3', quote: 'I was worried about my sugar levels, and the plan he gave me was simple and clear.', name: 'David M.', role: 'Patient', rating: '4.8' },
];
import PatientReviews from './PatientReviews.astro';

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = (await container.renderToString(PatientReviews, { props: { items: PATIENT_REVIEWS } })).replaceAll('&#39;', "'");
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per review card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-carousel-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(PATIENT_REVIEWS.length);
	return chunks;
}

describe('PatientReviews: panel', () => {
	test('is a labelled section with the two-line Figma heading', () => {
		expect(html).toContain(`id="${REVIEWS_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${REVIEWS_LAYOUT.headingId}"`);
		expect(html).toContain(REVIEWS_HEADING.line1);
		expect(html).toContain(REVIEWS_HEADING.line2);
	});

	test('heading is mint and uses the one shared section-heading style', () => {
		const tag = openingTag(html, `id="${REVIEWS_LAYOUT.headingId}"`);
		expect(tag).toContain('text-surface');
		expect(tag).toContain(SECTION_HEADING);
	});

	test('panel is tall and lets the cards bleed off the right edge on laptop widths', () => {
		const panel = openingTag(html, 'data-reviews-panel');
		expect(panel).toContain('laptop:py-25');
		expect(panel).toContain('min-[80rem]:pr-0');
		// a small laptop keeps a gap so the card never touches the panel edge
		expect(panel).toContain('laptop:pr-8');
	});

	test('heartbeat line is a thick pale pulse starting at the panel edge', () => {
		const svg = openingTag(html, 'data-reviews-pulse');
		expect(svg).toContain('left-0');
		const pulse = html.slice(html.indexOf('data-reviews-pulse'));
		expect(pulse.slice(0, pulse.indexOf('</svg>'))).toContain('stroke-width="12"');
	});
});

describe('PatientReviews: controls', () => {
	test('keeps the carousel hooks and accessible names', () => {
		expect(html).toContain('data-carousel-track');
		expect(html).toContain('aria-label="Previous review"');
		expect(html).toContain('aria-label="Next review"');
	});

	test('previous is a thin outlined square, next is a filled dark square', () => {
		const prev = openingTag(html, 'data-carousel-prev');
		const next = openingTag(html, 'data-carousel-next');
		expect(prev).toContain('rounded-lg');
		expect(prev).toMatch(/\bborder\b/);
		expect(prev).not.toContain('border-2');
		expect(next).toContain('rounded-lg');
		expect(next).toContain('bg-brand');
	});
});

describe('PatientReviews: cards', () => {
	test('each card is wide, light and rounded', () => {
		const tags = html.match(/<article[^>]*data-carousel-card[^>]*>/g) ?? [];
		expect(tags).toHaveLength(PATIENT_REVIEWS.length);
		for (const tag of tags) {
			expect(tag).toContain('w-[min(100%,38.75rem)]');
			expect(tag).toContain('bg-surface');
			expect(tag).toContain('rounded-[1.75rem]');
		}
	});

	test('quote, name and role come from content', () => {
		cardChunks(html).forEach((chunk, index) => {
			const review = PATIENT_REVIEWS[index]!;
			expect(chunk).toContain(`“${review.quote}”`);
			expect(chunk).toContain(review.name);
			expect(chunk).toContain(review.role);
		});
	});

	test('quote is large; name is regular weight, not bold', () => {
		for (const chunk of cardChunks(html)) {
			expect(openingTag(chunk, 'data-review-quote')).toContain('laptop:text-[1.75rem]');
			const name = openingTag(chunk, 'data-review-name');
			expect(name).toContain('font-normal');
			expect(name).not.toContain('font-bold');
		}
	});

	test('rating is a slate star with a large regular-weight number', () => {
		cardChunks(html).forEach((chunk, index) => {
			expect(openingTag(chunk, 'data-review-rating')).toContain('text-feature');
			const rating = chunk.slice(chunk.indexOf('data-review-rating'));
			expect(rating).toContain('<svg');
			expect(rating).toContain(PATIENT_REVIEWS[index]!.rating);
			expect(openingTag(rating, 'data-review-score')).toContain('font-normal');
		});
	});
});
