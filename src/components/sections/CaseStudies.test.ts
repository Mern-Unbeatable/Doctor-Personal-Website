import { SECTION_HEADING } from '../../lib/ui/classes';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	CASE_STUDIES,
	CASE_STUDIES_CARD_CTA,
	CASE_STUDIES_CTA,
	CASE_STUDIES_HEADING,
	CASE_STUDIES_LAYOUT,
} from '../../lib/case-studies/content';
import CaseStudies from './CaseStudies.astro';

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(CaseStudies);
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per case study; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-case-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(CASE_STUDIES.length);
	return chunks;
}

describe('CaseStudies: header', () => {
	test('is a labelled section with the Figma heading', () => {
		expect(html).toContain(`id="${CASE_STUDIES_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${CASE_STUDIES_LAYOUT.headingId}"`);
		expect(html).toContain(CASE_STUDIES_HEADING);
	});

	test('heading uses the one shared section-heading style', () => {
		const tag = openingTag(html, `id="${CASE_STUDIES_LAYOUT.headingId}"`);
		expect(tag).toContain(SECTION_HEADING);
	});

	test('"More Case Study" is one dark button with an inline arrow, no inset badge', () => {
		const tag = openingTag(html, 'data-case-cta');
		expect(tag).toContain(`href="${CASE_STUDIES_CTA.href}"`);
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		const cta = html.slice(html.indexOf('data-case-cta'), html.indexOf('</a>', html.indexOf('data-case-cta')));
		expect(cta).toContain(CASE_STUDIES_CTA.label);
		expect(cta.match(/<svg/g)).toHaveLength(1);
		expect(cta).not.toContain('data-arrow-badge');
	});
});

describe('CaseStudies: layout', () => {
	test('studies sit side by side from 1200px, stacked below', () => {
		expect(openingTag(html, 'data-case-grid')).toContain('min-[1200px]:grid-cols-2');
	});

	test('each study pairs a photo with a slightly narrower text card', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.slice(0, 600)).toContain('grid-cols-[1.17fr_1fr]');
		}
	});
});

describe('CaseStudies: cards', () => {
	test('each card links to its study and shows its title', () => {
		cardChunks(html).forEach((chunk, index) => {
			const study = CASE_STUDIES[index]!;
			expect(chunk).toContain(`href="${study.href}"`);
			expect(chunk).toContain(study.title);
		});
	});

	test('photo is a rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-case-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`--case-aspect: ${CASE_STUDIES_LAYOUT.cardImageAspect}`);
			expect(figure).toContain("aspect-(--case-aspect)");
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

	test('label bar is a light rounded bar inset in the card, ending with a dark badge', () => {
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
});
