import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import ButtonLink from './ButtonLink.svelte';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const render = (props: Record<string, unknown>) =>
	container.renderToString(ButtonLink, { props: { href: '/book-appointment', label: 'Book Appointment', ...props } });

/** Opening <a> tag of the rendered link. */
const anchor = (html: string) => html.match(/<a[^>]*>/)![0];

describe('ButtonLink: primary (Figma dark button)', () => {
	test('is a small-radius dark button with regular-weight text', async () => {
		const tag = anchor(await render({ variant: 'primary' }));
		expect(tag).toContain('rounded-lg');
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('font-normal');
		expect(tag).not.toContain('rounded-full');
		expect(tag).not.toContain('font-semibold');
	});

	test('keeps the label, link target and inline arrow', async () => {
		const html = await render({ variant: 'primary' });
		expect(html).toContain('href="/book-appointment"');
		expect(html).toContain('Book Appointment');
		expect(html).toContain('<svg');
	});

	test('hover stays inside the palette', async () => {
		const tag = anchor(await render({ variant: 'primary' }));
		expect(tag).toContain('hover:bg-feature');
		expect(tag).not.toContain('ink-deep');
	});
});

describe('ButtonLink: other variants', () => {
	test('solid keeps its pill shape', async () => {
		expect(anchor(await render({ variant: 'solid' }))).toContain('rounded-full');
	});

	test('outline is the small-radius outlined button from the Figma navbar', async () => {
		const tag = anchor(await render({ variant: 'outline' }));
		expect(tag).toContain('rounded-lg');
		expect(tag).toContain('border-brand-soft');
		expect(tag).toContain('font-normal');
		expect(tag).not.toContain('rounded-full');
	});
});
