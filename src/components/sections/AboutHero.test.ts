import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	ABOUT_PAGE_IMAGE,
	ABOUT_PAGE_INTRO,
	ABOUT_PAGE_LAYOUT,
	ABOUT_PAGE_TITLE,
} from '../../lib/about-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'AboutHero.astro'), 'utf8');

describe('AboutHero', () => {
	test('uses shared container and content tokens', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('ABOUT_PAGE_TITLE');
		expect(source).toContain('ABOUT_PAGE_INTRO');
		expect(source).toContain('ABOUT_PAGE_IMAGE');
		expect(source).toContain('id={ABOUT_PAGE_LAYOUT.sectionId}');
		expect(source).toContain('ABOUT_PAGE_LAYOUT.headingId');
	});

	test('matches Figma composition: mist only through title, gap, then photo + intro', () => {
		expect(ABOUT_PAGE_TITLE).toBe('About');
		expect(ABOUT_PAGE_INTRO).toContain('Internal Medicine');
		expect(ABOUT_PAGE_IMAGE.src).toBe('/assets/about.webp');
		expect(ABOUT_PAGE_LAYOUT.sectionId).toBe('about-hero');
		expect(source).toContain('text-center');
		expect(source).toContain('aspect-[2.05/1]');
		expect(source).toContain('rounded-[');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('#E2F0F0');
		expect(source).toContain('bg-surface');
		expect(source).toContain('pt-[clamp(1.25rem,3vw,2.25rem)]');
		expect(source).toContain('leading-[1.55]');
		expect(source).toContain('text-[1.125rem]');
	});
});
