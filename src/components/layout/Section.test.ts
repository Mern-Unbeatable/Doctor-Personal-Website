import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Section from './Section.astro';

test('Section renders landmark with id and labelled-by', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Section, {
		props: { id: 'hero', labelledBy: 'hero-heading' },
		slots: { default: '<p>Section body</p>' },
	});

	expect(result).toContain('id="hero"');
	expect(result).toContain('aria-labelledby="hero-heading"');
	expect(result).toContain('site-section');
	expect(result).toContain('Section body');
});
