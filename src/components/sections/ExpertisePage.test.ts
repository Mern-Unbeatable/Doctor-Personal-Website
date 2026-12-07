import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { EXPERTISE_LAYOUT } from '../../lib/expertise/content';
import { EXPERTISE_PAGE_CARDS } from '../../lib/expertise/sample';
import ExpertisePage from './ExpertisePage.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = (await container.renderToString(ExpertisePage, { props: { items: EXPERTISE_PAGE_CARDS } })).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-expertise-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(EXPERTISE_PAGE_CARDS.length);
	return chunks;
}

describe('ExpertisePage: grid (Figma)', () => {
	test('has three cards per row from laptop width, with extra space between the rows', () => {
		const grid = openingTag(html, 'data-expertise-grid');
		expect(grid).toContain('laptop:grid-cols-3');
		expect(grid).toContain('laptop:gap-y-14');
	});

	test('each card links to its area and shows the title', () => {
		cardChunks(html).forEach((chunk, index) => {
			const item = EXPERTISE_PAGE_CARDS[index]!;
			expect(chunk).toContain(`href="${item.href}"`);
			expect(chunk).toContain(item.title);
		});
	});
});

describe('ExpertisePage: cards (Figma)', () => {
	test('photo is its own rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-expertise-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`aspect-ratio: ${EXPERTISE_LAYOUT.cardImageAspect}`);
		}
	});

	test('label bar sits below the photo as a separate rounded bar, not inside the card shell', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-expertise-label')).toBeGreaterThan(chunk.indexOf('</figure>'));
			const label = openingTag(chunk, 'data-expertise-label');
			expect(label).toContain('bg-feature');
			expect(label).toContain('rounded-2xl');
		}
	});

	test('the link is not a clipped joined shell', () => {
		const links = html.match(/<a[^>]*data-expertise-card[^>]*>/g) ?? [];
		expect(links).toHaveLength(EXPERTISE_PAGE_CARDS.length);
		for (const link of links) {
			expect(link).not.toContain('overflow-hidden');
			expect(link).toContain('gap-4');
		}
	});

	test('each label ends with a large dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			const afterLabel = chunk.slice(chunk.indexOf('data-expertise-label'));
			const badge = openingTag(afterLabel, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-11');
		}
	});

	test('hover stays inside the palette and photos do not zoom', () => {
		expect(html).not.toContain('group-hover:scale');
		expect(html).not.toContain('ink-deep');
	});
});
