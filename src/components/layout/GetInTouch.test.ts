import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { GET_IN_TOUCH_FORM, GET_IN_TOUCH_HEADING } from '../../lib/get-in-touch/content';
import GetInTouch from './GetInTouch.astro';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

/** Opening tag of the flex row that holds the heading and the phone form. */
function rowTag(html: string): string {
	const match = html.match(/<div[^>]*class="[^"]*min-\[900px\]:flex-row[^"]*"[^>]*>/);
	if (!match) throw new Error('heading/form row not found');
	return match[0];
}

describe('GetInTouch: default banner', () => {
	test('shows the Figma heading lines and the phone form', async () => {
		const html = await container.renderToString(GetInTouch);
		expect(html).toContain(GET_IN_TOUCH_HEADING.line1);
		expect(html).toContain(GET_IN_TOUCH_HEADING.line2);
		expect(html).toContain(`placeholder="${GET_IN_TOUCH_FORM.phonePlaceholder}"`);
		expect(html).toContain(GET_IN_TOUCH_FORM.submitLabel);
	});

	test('field is aligned to the last heading line, not centered between the two', async () => {
		const row = rowTag(await container.renderToString(GetInTouch));
		expect(row).toContain('min-[900px]:items-end');
		expect(row).not.toContain('min-[900px]:items-center');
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

describe('GetInTouch: visual alignment', () => {
	test('default field is nudged down to the visual centre of the last heading line', async () => {
		const html = await container.renderToString(GetInTouch);
		expect(html).toContain('min-[900px]:translate-y-1.5');
	});

	test('about variant does not offset the field: both end on the same bottom edge', async () => {
		const html = await container.renderToString(GetInTouch, { props: { variant: 'about' } });
		expect(html).not.toContain('--field-h');
		expect(html).not.toContain('--about-fs');
		expect(html).not.toContain('min-[900px]:translate-y-[calc');
	});
});

describe('GetInTouch: about variant', () => {
	test('aligns the field to the last line of the paragraph-style heading, not its middle', async () => {
		const row = rowTag(await container.renderToString(GetInTouch, { props: { variant: 'about' } }));
		expect(row).toContain('min-[900px]:items-end');
		expect(row).not.toContain('min-[900px]:items-center');
	});
});
