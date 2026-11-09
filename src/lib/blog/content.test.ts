import { describe, expect, test } from 'vitest';
import {
	BLOG_CARD_CTA,
	BLOG_INITIAL_COUNT,
	BLOG_LAYOUT,
	BLOG_PAGE_TITLE,
	BLOG_POSTS,
	BLOG_SHOW_MORE,
	getBlogPostBySlug,
} from './content';

describe('blog page content', () => {
	test('exposes Figma page title', () => {
		expect(BLOG_PAGE_TITLE).toBe('Blog');
	});

	test('lists six posts: the four from the Figma, then two that load on request', () => {
		expect(BLOG_POSTS).toHaveLength(6);
		expect(BLOG_POSTS[0].titleLead).toContain('Diabetes');
		expect(BLOG_POSTS[1].titleLead).toContain('Blood Pressure');
		expect(BLOG_POSTS[2].titleRest).toContain('Disease Management');
		expect(BLOG_POSTS[3].titleRest).toContain('Care for Adults');
		expect(BLOG_POSTS[4]!.titleLead).toContain('Cholesterol');
		expect(BLOG_POSTS[5].titleLead).toContain('Thyroid');
	});

	test('each post links to its detail slug', () => {
		for (const post of BLOG_POSTS) {
			expect(post.href).toBe(`/blog/${post.slug}`);
			expect(post.intro.length).toBeGreaterThan(40);
			expect(post.sections.length).toBeGreaterThanOrEqual(3);
			expect(post.splitSections?.length).toBeGreaterThanOrEqual(2);
			expect(post.listSections?.length).toBeGreaterThanOrEqual(1);
		}
	});


	test('resolves posts by slug', () => {
		const post = getBlogPostBySlug('understanding-diabetes-early-signs-and-prevention');
		expect(post?.title).toContain('Diabetes');
		expect(post?.sections[0]?.heading).toBe('What Is Diabetes?');
		expect(post?.sections[1]?.heading).toBe('Why Early Detection Matters');
		expect(post?.splitSections?.[0]?.heading).toBe('Common Early Signs of Diabetes');
		expect(post?.splitSections?.[0]?.items).toHaveLength(6);
		expect(post?.splitSections?.[1]?.heading).toBe('Risk Factors for Diabetes');
		expect(post?.splitSections?.[1]?.imageSide).toBe('left');
		expect(post?.listSections?.[0]?.heading).toBe(
			'Preventing Diabetes Through Lifestyle Choices',
		);
		expect(post?.sections[2]?.heading).toBe('When to See a Doctor');
		expect(getBlogPostBySlug('missing')).toBeUndefined();
	});


	test('the thyroid post uses a thyroid photo, not an unrelated blood-sugar meter', () => {
		const post = BLOG_POSTS.find((p) => p.id === 'thyroid-health')!;
		expect(post.image.src).toBe('/assets/expertise-heart-thyroid.webp');
		expect(post.image.width / post.image.height).toBeCloseTo(1600 / 1195, 1);
	});

	test('exposes Show More and Read More CTAs', () => {
		expect(BLOG_SHOW_MORE).toBe('Show More');
		expect(BLOG_CARD_CTA).toBe('Read More');
	});

	test('exposes landmark ids', () => {
		expect(BLOG_LAYOUT.heroSectionId).toBe('blog-hero');
		expect(BLOG_LAYOUT.gridSectionId).toBe('blog-grid');
		expect(BLOG_LAYOUT.detailSectionId).toBe('blog-detail');
	});

	test('the grid first shows four posts; the added two load on request', () => {
		expect(BLOG_INITIAL_COUNT).toBe(4);
		expect(BLOG_POSTS.length).toBeGreaterThan(BLOG_INITIAL_COUNT);
	});

	test('every post has unique ids and slugs, a card title split, and no trailing full stop', () => {
		expect(new Set(BLOG_POSTS.map((p) => p.slug)).size).toBe(BLOG_POSTS.length);
		expect(new Set(BLOG_POSTS.map((p) => p.id)).size).toBe(BLOG_POSTS.length);
		for (const post of BLOG_POSTS.slice(BLOG_INITIAL_COUNT)) {
			expect(post.title).toBe(`${post.titleLead} ${post.titleRest}`);
			const [date, readTime] = post.meta.split(' | ');
			expect(date, post.slug).toContain(', 2025');
			expect(readTime, post.slug).toContain(' min read');
			for (const split of post.splitSections ?? []) expect(split.items.length).toBeGreaterThanOrEqual(5);
		}
	});
});
