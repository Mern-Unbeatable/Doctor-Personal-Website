import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Placeholder from './Placeholder.astro';

test('Placeholder renders section frame and container content', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Placeholder);

	expect(result).toContain('id="about"');
	expect(result).toContain('section-frame');
	expect(result).toContain('site-container');
	expect(result).toContain('Your content goes here');
	expect(result).toContain('Placeholder');
});
