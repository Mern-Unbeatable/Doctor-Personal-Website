import { SECTION_HEADING } from '../../lib/ui/classes';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	ARTICLES_COUNT,
	ARTICLES_CARD_CTA,
	ARTICLES_CTA,
	ARTICLES_HEADING,
	ARTICLES_LAYOUT,
} from '../../lib/articles/content';
import { BLOG_POSTS } from '../../lib/blog/sample';
import ReadArticles from './ReadArticles.astro';

/** The home cards are the newest blog posts. */
const ARTICLES = BLOG_POSTS.slice(0, ARTICLES_COUNT);

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = (await container.renderToString(ReadArticles, { props: { items: BLOG_POSTS } })).replaceAll('&#39;', "'");
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per article; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-article-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(ARTICLES.length);
	return chunks;
}

describe('ReadArticles: header', () => {
	test('is a labelled section with the Figma heading', () => {
		expect(html).toContain(`id="${ARTICLES_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${ARTICLES_LAYOUT.headingId}"`);
		expect(html).toContain(ARTICLES_HEADING);
	});

	test('heading uses the one shared section-heading style', () => {
		const tag = openingTag(html, `id="${ARTICLES_LAYOUT.headingId}"`);
		expect(tag).toContain(SECTION_HEADING);
	});

	test('"Read More" is one dark button with an inline arrow, no inset badge', () => {
		const tag = openingTag(html, 'data-article-cta');
		expect(tag).toContain(`href="${ARTICLES_CTA.href}"`);
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		const cta = html.slice(html.indexOf('data-article-cta'), html.indexOf('</a>', html.indexOf('data-article-cta')));
		expect(cta).toContain(ARTICLES_CTA.label);
		expect(cta.match(/<svg/g)).toHaveLength(1);
		expect(cta).not.toContain('data-arrow-badge');
	});
});

describe('ReadArticles: layout', () => {
	test('articles sit side by side from 1200px, stacked below', () => {
		expect(openingTag(html, 'data-article-grid')).toContain('min-[1200px]:grid-cols-2');
	});

	test('each article pairs a photo with a slightly narrower text column', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.slice(0, 600)).toContain('grid-cols-[1.17fr_1fr]');
		}
	});
});

describe('ReadArticles: cards', () => {
	test('each card links to its article and shows title and meta', () => {
		cardChunks(html).forEach((chunk, index) => {
			const article = ARTICLES[index]!;
			expect(chunk).toContain(`href="${article.href}"`);
			expect(chunk).toContain(article.titleLead);
			expect(chunk).toContain(article.titleRest);
			const [date] = article.meta.split(' | ');
			expect(chunk).toContain(date);
			expect(chunk).not.toMatch(/min read|মিনিটের পাঠ/);
		});
	});

	test('photo is a rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-article-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`--article-aspect: ${ARTICLES_LAYOUT.cardImageAspect}`);
			expect(figure).toContain('aspect-(--article-aspect)');
		}
	});

	test('text card follows the photo, is slate and rounded', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-article-body')).toBeGreaterThan(chunk.indexOf('</figure>'));
			const body = openingTag(chunk, 'data-article-body');
			expect(body).toContain('bg-feature');
			expect(body).toContain('rounded-3xl');
		}
	});

	test('title has a bold lead and a lighter, regular-weight rest in mint', () => {
		for (const chunk of cardChunks(html)) {
			expect(openingTag(chunk, 'data-article-lead')).toContain('font-bold');
			const rest = openingTag(chunk, 'data-article-rest');
			expect(rest).toContain('font-normal');
			expect(rest).toContain('text-surface');
		}
	});

	test('the meta line is only the date: no reading time and no divider', () => {
		for (const chunk of cardChunks(html)) {
			const meta = chunk.slice(chunk.indexOf('data-article-meta'), chunk.indexOf('</p>', chunk.indexOf('data-article-meta')));
			expect(meta).not.toContain('|');
			expect(meta).not.toMatch(/min read/);
		}
	});

	test('a slim slate "Read More" bar sits below the text card with a dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-article-bar')).toBeGreaterThan(chunk.indexOf('data-article-body'));
			const bar = openingTag(chunk, 'data-article-bar');
			expect(bar).toContain('bg-feature');
			expect(bar).toContain('rounded-2xl');
			const afterBar = chunk.slice(chunk.indexOf('data-article-bar'));
			expect(afterBar).toContain(ARTICLES_CARD_CTA);
			const badge = openingTag(afterBar, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-12');
		}
	});
});
