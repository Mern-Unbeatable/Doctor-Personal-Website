import { describe, expect, test } from 'vitest';
import {
	BLOG_CARD_CTA,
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

	test('lists four grid posts matching Figma', () => {
		expect(BLOG_POSTS).toHaveLength(4);
		expect(BLOG_POSTS[0].titleLead).toContain('Diabetes');
		expect(BLOG_POSTS[1].titleLead).toContain('Blood Pressure');
		expect(BLOG_POSTS[2].titleRest).toContain('Disease Management');
		expect(BLOG_POSTS[3].titleRest).toContain('Care for Adults');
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


	test('exposes Show More and Read More CTAs', () => {
		expect(BLOG_SHOW_MORE.label).toBe('Show More');
		expect(BLOG_CARD_CTA).toBe('Read More');
	});

	test('exposes landmark ids', () => {
		expect(BLOG_LAYOUT.heroSectionId).toBe('blog-hero');
		expect(BLOG_LAYOUT.gridSectionId).toBe('blog-grid');
		expect(BLOG_LAYOUT.detailSectionId).toBe('blog-detail');
	});
});
