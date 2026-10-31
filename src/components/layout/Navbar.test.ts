import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import { SITE_BRAND, SITE_CONTACT_CTA } from '../../lib/site/nav';
import Navbar from './Navbar.astro';

test('Navbar renders brand, primary links, and contact CTA', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Navbar);

	expect(result).toContain(SITE_BRAND);
	expect(result).toContain('aria-label="Primary"');
	expect(result).toContain(SITE_CONTACT_CTA.label);
	expect(result).toContain('Home');
	expect(result).toContain('About');
	expect(result).toContain('Blog');
	expect(result).toContain('Services');
});

test('Navbar supports overlay placement for the hero composition', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Navbar, {
		props: { placement: 'overlay' },
	});

	expect(result).toContain('data-placement="overlay"');
});
