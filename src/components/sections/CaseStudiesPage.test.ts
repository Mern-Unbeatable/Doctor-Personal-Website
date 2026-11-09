import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	CASE_STUDIES_CARD_CTA,
	CASE_STUDIES_INITIAL_COUNT,
	CASE_STUDIES_LAYOUT,
	CASE_STUDIES_PAGE,
	CASE_STUDIES_SHOW_MORE,
} from '../../lib/case-studies/content';
import CaseStudiesPage from './CaseStudiesPage.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = (await container.renderToString(CaseStudiesPage)).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per study; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-case-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(CASE_STUDIES_PAGE.length);
	return chunks;
}

describe('CaseStudiesPage: layout (Figma)', () => {
	test('studies sit side by side from 1200px and stacked below', () => {
		expect(openingTag(html, 'data-case-grid')).toContain('min-[1200px]:grid-cols-2');
	});

	test('each study pairs a photo with a slightly narrower text card', () => {
		for (const chunk of cardChunks(html)) {
			const head = chunk.slice(0, 600);
			expect(head).toContain('grid-cols-[1.17fr_1fr]');
			expect(head).toContain('gap-2');
		}
	});
});

describe('CaseStudiesPage: cards (Figma)', () => {
	test('each card links to its study and shows the title', () => {
		cardChunks(html).forEach((chunk, index) => {
			const study = CASE_STUDIES_PAGE[index]!;
			expect(chunk).toContain(`href="${study.href}"`);
			expect(chunk).toContain(study.title);
		});
	});

	test('photo is a rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-case-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`--case-aspect: ${CASE_STUDIES_LAYOUT.cardImageAspect}`);
			expect(figure).toContain('aspect-(--case-aspect)');
		}
	});

	test('text card follows the photo, is slate and rounded', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-case-body')).toBeGreaterThan(chunk.indexOf('</figure>'));
			const body = openingTag(chunk, 'data-case-body');
			expect(body).toContain('bg-feature');
			expect(body).toContain('rounded-3xl');
		}
	});

	test('title is light, regular weight in mint', () => {
		for (const chunk of cardChunks(html)) {
			const title = openingTag(chunk, 'data-case-title');
			expect(title).toContain('font-normal');
			expect(title).toContain('text-surface');
			expect(title).not.toContain('font-bold');
		}
	});

	test('"Full Case Study" is a light rounded bar inset in the card, ending with a dark badge', () => {
		for (const chunk of cardChunks(html)) {
			const bar = openingTag(chunk, 'data-case-bar');
			expect(bar).toContain('bg-surface');
			expect(bar).toContain('rounded-xl');
			const afterBar = chunk.slice(chunk.indexOf('data-case-bar'));
			expect(afterBar).toContain(CASE_STUDIES_CARD_CTA);
			const badge = openingTag(afterBar, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-11');
		}
	});

	test('hover stays inside the palette and photos do not zoom', () => {
		expect(html).not.toContain('group-hover:scale');
		expect(html).not.toContain('ink-deep');
	});
});

describe('CaseStudiesPage: Load more', () => {
	test('the first four studies are visible and the rest are marked to load on request', () => {
		const tags = html.match(/<li[^>]*data-case-item[^>]*>/g) ?? [];
		expect(tags).toHaveLength(CASE_STUDIES_PAGE.length);
		tags.forEach((tag, index) => {
			const extra = index >= CASE_STUDIES_INITIAL_COUNT;
			expect(tag.includes('data-case-extra'), `item ${index}`).toBe(extra);
			expect(/class="[^"]*\bhidden\b/.test(tag), `item ${index} hidden`).toBe(extra);
		});
	});

	test('the button asks for the extras and is visible while there are any', () => {
		const tag = openingTag(html, 'data-case-show-more');
		expect(tag).toContain('aria-controls="case-study-list"');
		expect(tag).not.toMatch(/class="[^"]*\bhidden\b/);
		expect(html).toContain('id="case-study-list"');
	});

	test('without JavaScript every study stays visible and the button is dropped', () => {
		expect(html).toContain('<noscript>');
		const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
		expect(noscript).toContain('[data-case-extra]{display:block');
		expect(noscript).toContain('[data-case-show-more]{display:none');
	});
});

describe('CaseStudiesPage: Show More (Figma)', () => {
	test('is one dark button with an inline arrow, no inset badge', () => {
		const tag = openingTag(html, 'data-case-show-more');
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		const start = html.indexOf('data-case-show-more');
		const control = html.slice(start, html.indexOf('</button>', start));
		expect(control).toContain(CASE_STUDIES_SHOW_MORE);
		expect(control.match(/<svg/g)).toHaveLength(1);
		expect(control).not.toContain('data-arrow-badge');
	});
});
