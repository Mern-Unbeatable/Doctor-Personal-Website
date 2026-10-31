import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import { SITE_CONTAINER } from '../../lib/ui/classes';
import Container from './Container.astro';

test('Container uses shared Tailwind site width classes', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Container, {
		slots: { default: '<p>Inside</p>' },
	});

	expect(result).toContain('max-w-[90rem]');
	expect(SITE_CONTAINER).toContain('max-w-[90rem]');
	expect(result).toContain('Inside');
});
