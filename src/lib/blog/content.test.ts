import { describe, expect, test } from 'vitest';
import {
	BLOG_CARD_CTA,
	BLOG_LAYOUT,
	BLOG_PAGE_TITLE,
	BLOG_POSTS,
	BLOG_SHOW_MORE,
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

	test('exposes Show More and Read More CTAs', () => {
		expect(BLOG_SHOW_MORE.label).toBe('Show More');
		expect(BLOG_CARD_CTA).toBe('Read More');
	});

	test('exposes landmark ids', () => {
		expect(BLOG_LAYOUT.heroSectionId).toBe('blog-hero');
		expect(BLOG_LAYOUT.gridSectionId).toBe('blog-grid');
	});
});
