import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { HERO_STATS } from '../../lib/hero/content';
import StatGroup from './StatGroup.svelte';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = await container.renderToString(StatGroup, { props: { items: HERO_STATS } });
});

/** Every opening tag carrying the given attribute. */
const tags = (attribute: string) => html.match(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`, 'g')) ?? [];

describe('StatGroup (Figma hero stats)', () => {
	test('renders every value and label', () => {
		for (const stat of HERO_STATS) {
			expect(html).toContain(stat.value);
			expect(html).toContain(stat.label);
		}
	});

	test('numbers are light, regular weight in dark teal, not heavy black', () => {
		expect(tags('data-stat-value')).toHaveLength(HERO_STATS.length);
		for (const tag of tags('data-stat-value')) {
			expect(tag).toContain('font-normal');
			expect(tag).toContain('text-brand');
			expect(tag).not.toMatch(/font-(bold|extrabold|semibold)/);
			expect(tag).not.toContain('text-ink');
		}
	});

	test('labels are a slightly lighter teal at regular weight', () => {
		expect(tags('data-stat-label')).toHaveLength(HERO_STATS.length);
		for (const tag of tags('data-stat-label')) {
			expect(tag).toContain('text-brand/80');
			expect(tag).toContain('font-normal');
			expect(tag).not.toContain('font-medium');
		}
	});

	test('each stat is centred over its label', () => {
		expect(tags('data-stat-item')).toHaveLength(HERO_STATS.length);
		for (const tag of tags('data-stat-item')) expect(tag).toContain('text-center');
	});
});
