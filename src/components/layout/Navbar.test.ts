import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { expect, test } from 'vitest';
import { SITE_BRAND, SITE_CONTACT_CTA, SITE_NAV_LINKS } from '../../lib/site/nav';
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
});

test('Navbar supports overlay placement for the hero composition', async () => {
	const result = await renderNavbar({ placement: 'overlay' });

	expect(result).toContain('data-placement="overlay"');
	expect(result).toContain('absolute');
});

const tagWith = (html: string, attribute: string) => html.match(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`))![0];

test('Navbar bar is a solid mint rectangle with small rounded corners, not a pill', async () => {
	const bar = tagWith(await renderNavbar(), 'data-navbar-bar');
	expect(bar).toContain('rounded-2xl');
	expect(bar).toContain('bg-surface');
	expect(bar).not.toContain('rounded-full');
	expect(bar).not.toContain('backdrop-blur');
});

test('Navbar brand is large and semibold', async () => {
	const brand = tagWith(await renderNavbar(), 'data-navbar-brand');
	expect(brand).toContain('font-semibold');
	expect(brand).toContain('text-xl');
	expect(brand).not.toContain('font-bold');
});

test('Navbar links are regular weight with a bold current page, and square-cornered hover', async () => {
	const html = await renderNavbar();
	const links = html.match(/<a[^>]*data-navbar-link[^>]*>/g) ?? [];
	expect(links).toHaveLength(SITE_NAV_LINKS.length);
	for (const link of links) {
		expect(link).not.toContain('rounded-full');
		expect(link).not.toContain('font-medium');
	}
	const current = links.filter((link) => link.includes('aria-current="page"'));
	expect(current).toHaveLength(1);
	expect(current[0]).toContain('font-semibold');
	for (const link of links.filter((l) => !l.includes('aria-current'))) expect(link).toContain('font-normal');
});

test('Navbar Contact button is a small-radius outlined button, not a pill', async () => {
	const html = await renderNavbar();
	const cta = html.match(new RegExp(`<a[^>]*href="${SITE_CONTACT_CTA.href}"[^>]*class="[^"]*border[^"]*"[^>]*>`))![0];
	expect(cta).toContain('rounded-lg');
	expect(cta).toContain('border-brand-soft');
	expect(cta).not.toContain('rounded-full');
});

test('Navbar mobile menu button follows the same small radius', async () => {
	const summary = tagWith(await renderNavbar(), 'data-navbar-menu');
	expect(summary).toContain('rounded-lg');
	expect(summary).not.toContain('rounded-full');
});
