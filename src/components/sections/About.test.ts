import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	ABOUT_CTA,
	ABOUT_DESCRIPTION,
	ABOUT_HEADING,
	ABOUT_IMAGE,
	ABOUT_LAYOUT,
} from '../../lib/about/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const aboutSource = readFileSync(join(dir, 'About.svelte'), 'utf8');
const wrapperSource = readFileSync(join(dir, 'About.astro'), 'utf8');

describe('About section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapperSource).toContain("import About from './About.svelte'");
		expect(aboutSource).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(aboutSource).toContain('ButtonLink');
		expect(aboutSource).not.toContain('<style');
	});

	test('uses Figma landmark, copy, image, and CTA modules', () => {
		expect(aboutSource).toContain('id={ABOUT_LAYOUT.sectionId}');
		expect(aboutSource).toContain('ABOUT_HEADING');
		expect(aboutSource).toContain('ABOUT_DESCRIPTION');
		expect(aboutSource).toContain('ABOUT_IMAGE');
		expect(aboutSource).toContain('ABOUT_CTA');
		expect(ABOUT_HEADING).toBe('About');
		expect(ABOUT_DESCRIPTION.emphasis).toBe('Internal Medicine');
		expect(ABOUT_DESCRIPTION.line2).toContain('specialist');
		expect(ABOUT_DESCRIPTION.line3).toContain('preventing');
		expect(ABOUT_IMAGE.src).toBe('/assets/about.webp');
		expect(ABOUT_CTA.label).toBe('More About Me');
		expect(ABOUT_LAYOUT.sectionId).toBe('about');
	});

	test('uses complete Tailwind breakpoint classes so utilities compile', () => {
		expect(aboutSource).toContain('flex-col');
		expect(aboutSource).toContain('min-[1020px]:flex-row');
		expect(aboutSource).toContain('min-[1020px]:items-center');
		expect(aboutSource).toContain('rounded-[2.5rem]');
		expect(aboutSource).toContain('bg-surface');
		expect(aboutSource).toContain('min-[1020px]:w-[min(62%,36rem)]');
		expect(aboutSource).toContain('min-[1020px]:gap-20');
		expect(aboutSource).toContain('<br />');
		expect(aboutSource).toContain('ABOUT_DESCRIPTION.line2');
		expect(aboutSource).toContain('ABOUT_DESCRIPTION.line3');
		expect(ABOUT_IMAGE.width).toBeGreaterThan(ABOUT_IMAGE.height);
		expect(ABOUT_LAYOUT.minLaptop).toBe('min-[1020px]');
	});
});
