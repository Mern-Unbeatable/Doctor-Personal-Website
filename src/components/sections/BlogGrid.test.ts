import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { BLOG_LAYOUT, BLOG_POSTS, BLOG_SHOW_MORE } from '../../lib/blog/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'BlogGrid.astro'), 'utf8');

describe('BlogGrid', () => {
	test('renders Figma 2×2 grid with Show More', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('BLOG_POSTS');
		expect(source).toContain('BLOG_SHOW_MORE');
		expect(source).toContain('id={BLOG_LAYOUT.gridSectionId}');
		expect(source).toContain('min-[900px]:grid-cols-2');
		expect(source).toContain('bg-feature');
		expect(BLOG_POSTS).toHaveLength(4);
		expect(BLOG_SHOW_MORE.label).toBe('Show More');
		expect(BLOG_LAYOUT.gridSectionId).toBe('blog-grid');
	});
});
