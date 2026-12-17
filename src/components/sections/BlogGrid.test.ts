import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	BLOG_CARD_CTA,
	BLOG_INITIAL_COUNT,
	BLOG_LAYOUT,
	BLOG_SHOW_MORE,
} from '../../lib/blog/content';
import { BLOG_POSTS } from '../../lib/blog/sample';
import BlogGrid from './BlogGrid.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = (await container.renderToString(BlogGrid, { props: { items: BLOG_POSTS } })).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per post card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-blog-card').slice(1);
	expect(chunks, 'cards must render').toHaveLength(BLOG_POSTS.length);
	return chunks;
}

describe('BlogGrid: layout (Figma)', () => {
	test('is the labelled blog grid, two posts per row from 1200px and stacked below', () => {
		expect(html).toContain(`id="${BLOG_LAYOUT.gridSectionId}"`);
		expect(openingTag(html, 'data-blog-grid')).toContain('min-[1200px]:grid-cols-2');
	});

	test('each post pairs a photo with a slightly narrower text column, 8px apart', () => {
		for (const chunk of cardChunks(html)) {
			const head = chunk.slice(0, 600);
			expect(head).toContain('grid-cols-[1.17fr_1fr]');
			expect(head).toContain('gap-2');
		}
	});
});

describe('BlogGrid: cards (Figma)', () => {
	test('each card links to its post and shows both title parts and the meta', () => {
		cardChunks(html).forEach((chunk, index) => {
			const post = BLOG_POSTS[index]!;
			expect(chunk).toContain(`href="${post.href}"`);
			expect(chunk).toContain(post.titleLead);
			expect(chunk).toContain(post.titleRest);
			const [date] = post.meta.split(' | ');
			expect(chunk).toContain(date);
			// a blog card shows the date only: no reading time
			expect(chunk).not.toMatch(/min read|মিনিটের পাঠ/);
			expect(chunk).not.toContain('mx-3 text-surface/80');
		});
	});

	test('photo is a rounded shape at the Figma aspect ratio', () => {
		for (const chunk of cardChunks(html)) {
			const figure = openingTag(chunk, 'data-blog-image');
			expect(figure).toContain('rounded-3xl');
			expect(figure).toContain(`--blog-aspect: ${BLOG_LAYOUT.cardImageAspect}`);
			expect(figure).toContain('aspect-(--blog-aspect)');
		}
	});

	test('text card follows the photo, is slate and rounded', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-blog-body')).toBeGreaterThan(chunk.indexOf('</figure>'));
			const body = openingTag(chunk, 'data-blog-body');
			expect(body).toContain('bg-feature');
			expect(body).toContain('rounded-3xl');
		}
	});

	test('title has a bold white lead and a lighter mint rest', () => {
		for (const chunk of cardChunks(html)) {
			expect(openingTag(chunk, 'data-blog-lead')).toContain('font-bold');
			const rest = openingTag(chunk, 'data-blog-rest');
			expect(rest).toContain('font-normal');
			expect(rest).toContain('text-surface');
		}
	});

	test('the meta line is only the date: no reading time and no divider', () => {
		for (const chunk of cardChunks(html)) {
			const meta = chunk.slice(chunk.indexOf('data-blog-meta'), chunk.indexOf('</p>', chunk.indexOf('data-blog-meta')));
			expect(meta).not.toContain('|');
			expect(meta).not.toMatch(/min read/);
		}
	});

	test('a slim "Read More" bar sits below the text card with a dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.indexOf('data-blog-bar')).toBeGreaterThan(chunk.indexOf('data-blog-body'));
			const bar = openingTag(chunk, 'data-blog-bar');
			expect(bar).toContain('bg-feature');
			expect(bar).toContain('rounded-2xl');
			const afterBar = chunk.slice(chunk.indexOf('data-blog-bar'));
			expect(afterBar).toContain(BLOG_CARD_CTA);
			const badge = openingTag(afterBar, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-12');
		}
	});

	test('hover stays inside the palette and photos do not zoom', () => {
		expect(html).not.toContain('group-hover:scale');
		expect(html).not.toContain('ink-deep');
	});
});

describe('BlogGrid: Show More (Figma)', () => {
	test('is one dark button with an inline arrow, no inset badge', () => {
		const tag = openingTag(html, 'data-blog-show-more');
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		const start = html.indexOf('data-blog-show-more');
		const link = html.slice(start, html.indexOf('</button>', start));
		expect(link).toContain(BLOG_SHOW_MORE);
		expect(link.match(/<svg/g)).toHaveLength(1);
		expect(link).not.toContain('data-arrow-badge');
	});
});

/** True when the tag's class list contains the exact class name. */
function hasClass(tag: string, name: string): boolean {
	const value = tag.match(/class="([^"]*)"/)?.[1] ?? '';
	return value.split(/\s+/).includes(name);
}

describe('BlogGrid: Load more', () => {
	test('the first four posts are visible and the rest are marked to load on request', () => {
		const tags = html.match(/<li[^>]*data-blog-item[^>]*>/g) ?? [];
		expect(tags).toHaveLength(BLOG_POSTS.length);
		tags.forEach((tag, index) => {
			const extra = index >= BLOG_INITIAL_COUNT;
			expect(tag.includes('data-blog-extra'), `item ${index}`).toBe(extra);
			expect(hasClass(tag, 'hidden'), `item ${index} hidden`).toBe(extra);
		});
	});

	test('the button is a real button that controls the list and is visible while extras exist', () => {
		const tag = openingTag(html, 'data-blog-show-more');
		expect(tag.startsWith('<button')).toBe(true);
		expect(tag).toContain('aria-controls="blog-list"');
		expect(hasClass(tag, 'hidden')).toBe(false);
		expect(html).toContain('id="blog-list"');
	});

	test('without JavaScript every post stays visible and the button is dropped', () => {
		const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
		expect(noscript).toContain('[data-blog-extra]{display:block');
		expect(noscript).toContain('[data-blog-show-more]{display:none');
	});
});
