import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	ABOUT_EXPERTISE_HEADING,
	ABOUT_EXPERTISE_IMAGE,
	ABOUT_EXPERTISE_ITEMS,
	ABOUT_EXPERTISE_LAYOUT,
} from '../../lib/about-expertise/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'AboutExpertise.astro'), 'utf8');

describe('AboutExpertise', () => {
	test('uses shared container and content tokens', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('ABOUT_EXPERTISE_HEADING');
		expect(source).toContain('ABOUT_EXPERTISE_ITEMS');
		expect(source).toContain('ABOUT_EXPERTISE_IMAGE');
		expect(source).toContain('id={ABOUT_EXPERTISE_LAYOUT.sectionId}');
	});

	test('matches Figma composition: list left, photo right', () => {
		expect(ABOUT_EXPERTISE_HEADING).toBe('Areas of Expertise');
		expect(ABOUT_EXPERTISE_ITEMS).toHaveLength(5);
		expect(ABOUT_EXPERTISE_IMAGE.src).toBe('/assets/about-expertise.webp');
		expect(ABOUT_EXPERTISE_LAYOUT.sectionId).toBe('about-expertise');
		expect(source).toContain('min-[1020px]:flex-row');
		expect(source).toContain('flex-col-reverse');
		expect(source).toContain('min-[1020px]:gap-16');
		expect(source).toContain('min-[1020px]:gap-x-[clamp(3rem,6vw,5.5rem)]');
		expect(source).toContain('min-[1020px]:w-[min(52%,34rem)]');
		expect(source).toContain('aspect-[6/5]');
		expect(source).toContain('bg-surface');
		expect(source).toContain('rounded-[');
	});
});
