import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import SectionFrame from './SectionFrame.astro';

test('SectionFrame wraps slot content in reusable frame', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(SectionFrame, {
		slots: { default: '<p>Frame body</p>' },
	});

	expect(result).toContain('section-frame');
	expect(result).toContain('Frame body');
});

test('SectionFrame fullScreen adds screen height class', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(SectionFrame, {
		props: { fullScreen: true },
		slots: { default: '<p>Tall</p>' },
	});

	expect(result).toContain('section-frame--screen');
});
