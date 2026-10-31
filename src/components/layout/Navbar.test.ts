import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { expect, test } from 'vitest';
import { SITE_BRAND, SITE_CONTACT_CTA } from '../../lib/site/nav';
import Navbar from './Navbar.astro';

async function renderNavbar(props?: { placement?: 'page' | 'overlay' }) {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	return container.renderToString(Navbar, { props });
}

test('Navbar renders brand, primary links, and contact CTA', async () => {
	const result = await renderNavbar();

	expect(result).toContain(SITE_BRAND);
	expect(result).toContain('aria-label="Primary"');
	expect(result).toContain(SITE_CONTACT_CTA.label);
	expect(result).toContain('Home');
	expect(result).toContain('About');
	expect(result).toContain('Blog');
	expect(result).toContain('Services');
	expect(result).toContain('rounded-full');
});

test('Navbar supports overlay placement for the hero composition', async () => {
	const result = await renderNavbar({ placement: 'overlay' });

	expect(result).toContain('data-placement="overlay"');
	expect(result).toContain('absolute');
});
