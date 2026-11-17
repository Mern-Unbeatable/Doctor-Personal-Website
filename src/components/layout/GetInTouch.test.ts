import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { GET_IN_TOUCH_HEADING } from '../../lib/get-in-touch/content';
import GetInTouch from './GetInTouch.astro';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

describe('GetInTouch: default banner', () => {
	test('shows the Figma heading lines', async () => {
		const html = await container.renderToString(GetInTouch);
		expect(html).toContain(GET_IN_TOUCH_HEADING.line1);
		expect(html).toContain(GET_IN_TOUCH_HEADING.line2);
	});

	test('has no email or phone field, form or button: it is only a heading', async () => {
		for (const props of [{}, { variant: 'about' }]) {
			const html = await container.renderToString(GetInTouch, { props });
			expect(html).not.toContain('<form');
			expect(html).not.toContain('<input');
			expect(html).not.toContain('<button');
		}
	});
});

describe('GetInTouch: heading weight', () => {
	const headingTag = (html: string) => html.match(/<h2[^>]*id="get-in-touch-heading"[^>]*>/)![0];

	test('the home banner heading is semibold, not heavy bold', async () => {
		const tag = headingTag(await container.renderToString(GetInTouch));
		expect(tag).toContain('font-semibold');
		expect(tag).not.toContain('font-bold');
	});

	test('the About banner heading keeps its semibold weight', async () => {
		const tag = headingTag(await container.renderToString(GetInTouch, { props: { variant: 'about' } }));
		expect(tag).toContain('font-semibold');
	});
});
