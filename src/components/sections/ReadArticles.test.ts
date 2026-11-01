import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { ARTICLES, ARTICLES_HEADING, ARTICLES_LAYOUT } from '../../lib/articles/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ReadArticles.astro'), 'utf8');

describe('ReadArticles section', () => {
	test('is Astro + Tailwind with SITE_CONTAINER', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
		expect(source).not.toContain('client:load');
	});

	test('renders Figma articles header and split cards', () => {
		expect(source).toContain('ARTICLES_LAYOUT.sectionId');
		expect(source).toContain('ARTICLES_HEADING');
		expect(source).toContain('ARTICLES_CTA');
		expect(source).toContain('ARTICLES_CARD_CTA');
		expect(source).toContain('min-[900px]:grid-cols-2');
		expect(source).toContain('bg-feature');
		expect(ARTICLES_HEADING).toBe('Read Articles');
		expect(ARTICLES).toHaveLength(2);
		expect(ARTICLES_LAYOUT.sectionId).toBe('articles');
	});
});
