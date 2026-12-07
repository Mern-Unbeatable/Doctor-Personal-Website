import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	SERVICES_DESCRIPTION,
	SERVICES_HEADING,
	SERVICES_LAYOUT,
} from '../../lib/services/content';
import { SERVICES_PAGE_CARDS } from '../../lib/services-page/sample';
import MyServices from './MyServices.astro';

/** The cards are the services of the Services page. */
const SERVICES_CARDS = SERVICES_PAGE_CARDS;

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(MyServices, { props: { items: SERVICES_CARDS } });
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-carousel-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(SERVICES_CARDS.length);
	return chunks;
}

describe('MyServices: structure', () => {
	test('is a labelled section with the two-line Figma heading and intro', () => {
		expect(html).toContain(`id="${SERVICES_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${SERVICES_LAYOUT.headingId}"`);
		expect(html).toContain(SERVICES_HEADING.line1);
		expect(html).toContain(SERVICES_HEADING.line2);
		expect(html).toContain(SERVICES_DESCRIPTION);
	});

	test('keeps the carousel hooks the script relies on', () => {
		expect(html).toContain('data-carousel-track');
		expect(html).toContain('data-carousel-prev');
		expect(html).toContain('data-carousel-next');
		expect(html).toContain('aria-label="Previous services"');
		expect(html).toContain('aria-label="Next services"');
	});

	test('renders one linked card per service', () => {
		cardChunks(html).forEach((chunk, index) => {
			const card = SERVICES_CARDS[index]!;
			expect(chunk).toContain(`href="${card.href}"`);
			expect(chunk).toContain(card.title.replaceAll('&', '&amp;'));
		});
	});
});

describe('MyServices: Figma panel', () => {
	test('heading and intro use the light mint text color', () => {
		expect(openingTag(html, `id="${SERVICES_LAYOUT.headingId}"`)).toContain('text-surface');
		expect(openingTag(html, 'data-services-intro')).toContain('text-surface');
	});

	test('cards bleed to the right edge of the panel on laptop widths', () => {
		expect(openingTag(html, 'data-services-panel')).toContain('laptop:pr-0');
	});
});

describe('MyServices: Figma controls', () => {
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

describe('MyServices: Figma cards', () => {
	test('card is not a joined white box; the photo and label are separate shapes', () => {
		for (const chunk of cardChunks(html)) {
			const articleTag = html.slice(
				html.lastIndexOf('<article', html.indexOf(chunk.slice(0, 40))),
				html.indexOf(chunk.slice(0, 40)),
			);
			expect(articleTag).not.toContain('bg-white');
			const figure = openingTag(chunk, 'data-services-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`aspect-ratio: ${SERVICES_LAYOUT.cardImageAspect}`);
		}
	});

	test('label bar sits below the photo as a light rounded bar', () => {
		for (const chunk of cardChunks(html)) {
			const figureEnd = chunk.indexOf('</figure>');
			const labelStart = chunk.indexOf('data-services-label');
			expect(figureEnd).toBeGreaterThan(-1);
			expect(labelStart).toBeGreaterThan(figureEnd);
			const label = openingTag(chunk, 'data-services-label');
			expect(label).toContain('bg-surface');
			expect(label).toContain('rounded-2xl');
		}
	});

	test('each label bar ends with a dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			const label = chunk.slice(chunk.indexOf('data-services-label'));
			expect(openingTag(label, 'data-arrow-badge')).toContain('bg-brand');
		}
	});
});
