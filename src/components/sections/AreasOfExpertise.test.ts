import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	EXPERTISE_CTA,
	EXPERTISE_HEADING,
	EXPERTISE_LAYOUT,
} from '../../lib/expertise/content';
import { EXPERTISE_CARDS } from '../../lib/expertise/sample';
import AreasOfExpertise from './AreasOfExpertise.astro';

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(AreasOfExpertise, { props: { items: EXPERTISE_CARDS } });
});

/** Returns the opening tag of the first element carrying the given data attribute. */
function openingTag(source: string, dataAttribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${dataAttribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${dataAttribute}`);
	return match[0];
}

/** Splits the markup into one chunk per card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-expertise-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(EXPERTISE_CARDS.length);
	return chunks;
}

describe('AreasOfExpertise: structure', () => {
	test('is a labelled section with the Figma heading', () => {
		expect(html).toContain(`id="${EXPERTISE_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${EXPERTISE_LAYOUT.headingId}"`);
		expect(html).toMatch(new RegExp(`<h2[^>]*id="${EXPERTISE_LAYOUT.headingId}"[^>]*>\\s*${EXPERTISE_HEADING}`));
	});

	test('renders one linked card per expertise item', () => {
		const chunks = cardChunks(html);
		expect(chunks).toHaveLength(EXPERTISE_CARDS.length);
		EXPERTISE_CARDS.forEach((card, index) => {
			expect(chunks[index]).toContain(`href="${card.href}"`);
			expect(chunks[index]).toContain(card.title.replaceAll('&', '&amp;'));
		});
	});
});

describe('AreasOfExpertise: Figma "See More" button', () => {
	const cta = () => html.slice(html.indexOf('data-expertise-cta') - 60, html.indexOf('</a>', html.indexOf('data-expertise-cta')));

	test('links to the expertise page with the Figma label', () => {
		expect(openingTag(html, 'data-expertise-cta')).toContain(`href="${EXPERTISE_CTA.href}"`);
		expect(cta()).toContain(EXPERTISE_CTA.label);
	});

	test('is one solid dark button with an inline arrow, not a bar with an inset badge', () => {
		const tag = openingTag(html, 'data-expertise-cta');
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		expect(cta().match(/<svg/g)).toHaveLength(1);
		expect(cta()).not.toContain('data-arrow-badge');
	});
});

describe('AreasOfExpertise: Figma cards', () => {
	test('photo is its own rounded shape with the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-expertise-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`aspect-ratio: ${EXPERTISE_LAYOUT.cardImageAspect}`);
		}
	});

	test('label bar sits below the photo as a separate rounded bar, not inside the figure', () => {
		for (const chunk of cardChunks(html)) {
			const figureEnd = chunk.indexOf('</figure>');
			const labelStart = chunk.indexOf('data-expertise-label');
			expect(figureEnd).toBeGreaterThan(-1);
			expect(labelStart).toBeGreaterThan(figureEnd);
			const label = openingTag(chunk, 'data-expertise-label');
			expect(label).toContain('bg-feature');
			expect(label).toContain('rounded-2xl');
		}
	});

	test('each label bar ends with a dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			const label = chunk.slice(chunk.indexOf('data-expertise-label'));
			expect(label).toContain('data-arrow-badge');
			expect(openingTag(label, 'data-arrow-badge')).toContain('bg-brand');
		}
	});

	test('keeps cards stacked on mobile and 3-up from laptop width', () => {
		expect(html).toContain('grid-cols-1');
		expect(html).toContain('laptop:grid-cols-3');
	});
});
