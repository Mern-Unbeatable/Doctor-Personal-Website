import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, test } from 'vitest';
import {
	HERO_CREDENTIALS,
	HERO_IMAGE,
	HERO_PRIMARY_CTA,
	HERO_STATS,
	HERO_TITLE,
} from '../../lib/hero/content';
import { SITE_BRAND, SITE_CONTACT_CTA } from '../../lib/site/nav';
import Hero from './Hero.astro';

describe('Hero', () => {
	test('renders full-screen section shell with Figma copy', async () => {
		const container = await AstroContainer.create();
		const result = await container.renderToString(Hero);

		expect(result).toContain('id="hero"');
		expect(result).toContain('section-frame');
		expect(result).toContain('section-frame--screen');
		expect(result).toContain('site-container');
		expect(result).toContain(HERO_TITLE);
		expect(result).toContain(HERO_CREDENTIALS);
		expect(result).toContain(SITE_BRAND);
		expect(result).toContain(HERO_PRIMARY_CTA.label);
		expect(result).toContain(SITE_CONTACT_CTA.label);
		expect(result).toContain(HERO_IMAGE.src);
	});

	test('renders social-proof stats from content config', async () => {
		const container = await AstroContainer.create();
		const result = await container.renderToString(Hero);

		for (const stat of HERO_STATS) {
			expect(result).toContain(stat.value);
			expect(result).toContain(stat.label);
		}
	});
});
