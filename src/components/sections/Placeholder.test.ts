import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Placeholder from './Placeholder.astro';

test('Placeholder renders heading and about section', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Placeholder);

	expect(result).toContain('id="about"');
	expect(result).toContain('Your content goes here');
	expect(result).toContain('Placeholder');
});
