import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { HERO_PRIMARY_CTA, HERO_STATS, HERO_TITLE } from '../../lib/hero/content';
import Hero from './Hero.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = await container.renderToString(Hero);
});

describe('Hero: bottom row', () => {
	test('shows the title, the booking button and both stats', () => {
		expect(html).toContain(HERO_TITLE);
		expect(html).toContain(HERO_PRIMARY_CTA.label);
		for (const stat of HERO_STATS) {
			expect(html).toContain(stat.value);
			expect(html).toContain(stat.label);
		}
	});

	test('booking button is the Figma dark button, not a pill', () => {
		const link = html.match(new RegExp(`<a[^>]*href="${HERO_PRIMARY_CTA.href}"[^>]*>`))![0];
		expect(link).toContain('rounded-lg');
		expect(link).not.toContain('rounded-full');
	});

	test('button and stats are centred on one line from tablet width', () => {
		const row = html.match(/<div[^>]*data-hero-actions[^>]*>/)![0];
		expect(row).toContain('md:items-center');
		expect(row).not.toContain('md:items-end');
	});
});
