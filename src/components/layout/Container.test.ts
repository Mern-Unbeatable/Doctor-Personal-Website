import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Container from './Container.astro';

test('Container renders site-container wrapper', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Container, {
		slots: { default: '<p>Inside</p>' },
	});

	expect(result).toContain('site-container');
	expect(result).toContain('Inside');
});
