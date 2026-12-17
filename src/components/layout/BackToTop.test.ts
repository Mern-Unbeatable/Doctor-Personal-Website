import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import BackToTop from './BackToTop.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = await container.renderToString(BackToTop);
});

const link = () => html.match(/<a[^>]*data-back-to-top[^>]*>/)![0];

describe('BackToTop', () => {
	test('links to the top of the page with an accessible name', () => {
		expect(link()).toContain('href="#main"');
		expect(link()).toContain('aria-label="Back to top"');
	});

	test('starts hidden and unreachable, so it does not cover the hero at the top', () => {
		expect(link()).toContain('opacity-0');
		expect(link()).toContain('pointer-events-none');
		expect(link()).toContain('tabindex="-1"');
	});

	test('becomes visible and clickable once marked visible', () => {
		expect(link()).toContain('data-[visible=true]:opacity-100');
		expect(link()).toContain('data-[visible=true]:pointer-events-auto');
	});
});
