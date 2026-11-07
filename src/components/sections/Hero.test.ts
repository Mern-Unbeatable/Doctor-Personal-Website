import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	HERO_CREDENTIALS,
	HERO_IMAGE,
	HERO_PRIMARY_CTA,
	HERO_STATS,
	HERO_TITLE,
} from '../../lib/hero/content';
import { SITE_BRAND, SITE_CONTACT_CTA } from '../../lib/site/nav';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const heroSource = readFileSync(
	join(dirname(fileURLToPath(import.meta.url)), 'Hero.svelte'),
	'utf8',
);

describe('Hero.svelte', () => {
	test('is full-page Svelte + Tailwind', () => {
		expect(heroSource).toContain('h-screen');
		expect(heroSource).toContain('min-h-screen');
		expect(heroSource).toContain('id="hero"');
		expect(heroSource).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
	});

	test('wires Figma copy from content modules', () => {
		expect(HERO_TITLE).toBe('Meet Dr. Kamrul');
		expect(HERO_CREDENTIALS).toBe('MBBS, FCPS (Medicine)');
		expect(HERO_IMAGE.src).toBe('/assets/dr.webp');
		expect(HERO_PRIMARY_CTA.label).toBe('Book Appointment');
		expect(SITE_BRAND).toBe('Dr. Kamrul');
		expect(SITE_CONTACT_CTA.label).toBe('Contact Me');
		expect(HERO_STATS).toHaveLength(2);
	});
});
