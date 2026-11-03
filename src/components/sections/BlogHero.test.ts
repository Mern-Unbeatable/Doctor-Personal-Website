import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { BLOG_LAYOUT, BLOG_PAGE_TITLE } from '../../lib/blog/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'BlogHero.astro'), 'utf8');

describe('BlogHero', () => {
	test('uses mist band and centered Blog title', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('BLOG_PAGE_TITLE');
		expect(source).toContain('id={BLOG_LAYOUT.heroSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('#E2F0F0');
		expect(source).toContain('text-center');
		expect(BLOG_PAGE_TITLE).toBe('Blog');
		expect(BLOG_LAYOUT.heroSectionId).toBe('blog-hero');
	});

	test('starts grid at the same offset as About hero image', () => {
		expect(source).toContain('pt-[clamp(1.25rem,3vw,2.25rem)]');
		expect(source).toContain('BlogGrid');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
	});
});
