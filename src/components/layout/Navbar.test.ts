import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Navbar from './Navbar.astro';

test('Navbar renders brand and primary links', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Navbar);

	expect(result).toContain('Doctor');
	expect(result).toContain('aria-label="Primary"');
	expect(result).toContain('Home');
	expect(result).toContain('About');
	expect(result).toContain('Contact');
});
