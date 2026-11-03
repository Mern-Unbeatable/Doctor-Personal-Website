import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { BLOG_LAYOUT, BLOG_POSTS } from '../../lib/blog/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'BlogDetail.astro'), 'utf8');

describe('BlogDetail', () => {
	test('uses shared container and detail landmarks', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('post.title');
		expect(source).toContain('post.intro');
		expect(source).toContain('post.sections');
		expect(source).toContain('id={BLOG_LAYOUT.detailSectionId}');
		expect(BLOG_LAYOUT.detailSectionId).toBe('blog-detail');
	});

	test('matches Figma detail composition', () => {
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('#E2F0F0');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
		expect(source).toContain('aspect-[2.05/1]');
		expect(source).toContain('rounded-[');
		expect(source).toContain('split.items');
		expect(source).toContain('splits');
		expect(BLOG_POSTS[0].sections[0].heading).toBe('What Is Diabetes?');
		expect(BLOG_POSTS[0].splitSections?.[0]?.heading).toBe('Common Early Signs of Diabetes');
		expect(BLOG_POSTS[0].splitSections?.[1]?.heading).toBe('Risk Factors for Diabetes');
		expect(BLOG_POSTS[0].listSections?.[0]?.heading).toContain('Lifestyle Choices');
		expect(BLOG_POSTS[0].sections[2]?.heading).toBe('When to See a Doctor');
	});
});



