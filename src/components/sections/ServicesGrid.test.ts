import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	SERVICES_PAGE_INTRO,
	SERVICES_PAGE_LAYOUT,
	SERVICES_PAGE_TITLE,
} from '../../lib/services-page/content';
import { SERVICES_PAGE_CARDS } from '../../lib/services-page/sample';
import ServicesGrid from './ServicesGrid.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = (await container.renderToString(ServicesGrid, { props: { items: SERVICES_PAGE_CARDS } })).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per service card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-service-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(SERVICES_PAGE_CARDS.length);
	return chunks;
}

describe('Services page content (Figma)', () => {
	test('title has no trailing full stop', () => {
		expect(SERVICES_PAGE_TITLE).toBe('My Services');
	});
});

describe('ServicesGrid: panel (Figma)', () => {
	test('intro is large mint text', () => {
		const intro = openingTag(html, 'data-services-intro');
		expect(intro).toContain('text-surface');
		expect(intro).toContain('text-[clamp(1.5rem,2.7vw,2.375rem)]');
		expect(html).toContain(SERVICES_PAGE_INTRO);
	});

	test('panel has the generous Figma padding', () => {
		const panel = openingTag(html, 'data-services-panel');
		expect(panel).toContain('laptop:px-20');
		expect(panel).toContain('laptop:pt-20');
	});

	test('cards sit three per row from laptop width', () => {
		expect(openingTag(html, 'data-services-list')).toContain('laptop:grid-cols-3');
	});
});

describe('ServicesGrid: cards (Figma)', () => {
	test('each card links to its service and shows the title', () => {
		cardChunks(html).forEach((chunk, index) => {
			const card = SERVICES_PAGE_CARDS[index]!;
			expect(chunk).toContain(`href="${card.href}"`);
			expect(chunk).toContain(card.title);
		});
	});

	test('photo is its own rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-service-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`--service-aspect: ${SERVICES_PAGE_LAYOUT.cardImageAspect}`);
			expect(figure).toContain('aspect-(--service-aspect)');
		}
	});

	test('the card is not a joined white box: photo and label are separate shapes', () => {
		for (const chunk of cardChunks(html)) {
			const link = html.slice(html.lastIndexOf('<a', html.indexOf(chunk.slice(0, 30))), html.indexOf(chunk.slice(0, 30)) + 30);
			expect(link).not.toContain('bg-white');
			expect(chunk.indexOf('data-service-label')).toBeGreaterThan(chunk.indexOf('</figure>'));
		}
	});

	test('label bar is a light rounded bar with a larger regular-weight title', () => {
		for (const chunk of cardChunks(html)) {
			const label = openingTag(chunk, 'data-service-label');
			expect(label).toContain('bg-surface');
			expect(label).toContain('rounded-2xl');
			const title = openingTag(chunk, 'data-service-title');
			expect(title).toContain('font-normal');
			expect(title).toContain('laptop:text-[1.375rem]');
		}
	});

	test('each label ends with a large dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			const afterLabel = chunk.slice(chunk.indexOf('data-service-label'));
			const badge = openingTag(afterLabel, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-14');
		}
	});

	test('hover stays inside the palette and photos do not zoom', () => {
		expect(html).not.toContain('group-hover:scale');
		expect(html).not.toContain('ink-deep');
	});
});

describe('ServicesGrid: embedded in the title section', () => {
	test('does not paint a solid background over the title fade', async () => {
		const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
		const embedded = await container.renderToString(ServicesGrid, { props: { embedded: true } });
		expect(openingTag(embedded, `id="${SERVICES_PAGE_LAYOUT.gridSectionId}"`)).not.toContain('bg-surface');
	});
});
