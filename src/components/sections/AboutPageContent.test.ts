import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { stubBackendChambers } from '../../lib/chambers/test-support';
import {
	ABOUT_EXPERTISE_INTRO,
	ABOUT_EXPERTISE_ITEMS,
	ABOUT_PAGE_INTRO,
	ABOUT_PAGE_INTRO_MORE,
} from '../../lib/about/content';
import { EDUCATION_CREDENTIALS_INTRO, EDUCATION_CREDENTIALS_ITEMS } from '../../lib/education-credentials/content';
import { TREATMENT_APPROACH_PARAGRAPHS } from '../../lib/treatment-approach/content';
import AboutExpertise from './AboutExpertise.astro';
import AboutHero from './AboutHero.astro';
import EducationCredentials from './EducationCredentials.astro';
import TreatmentApproach from './TreatmentApproach.astro';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	stubBackendChambers();
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const render = (component: any) => container.renderToString(component);
const escape = (text: string) => text.replaceAll('&', '&amp;');

describe('About page shows the added content', () => {
	test('intro photo is followed by both intro paragraphs, in the same style', async () => {
		const html = await render(AboutHero);
		const paragraphs = html.match(/<p[^>]*data-about-intro[^>]*>/g) ?? [];
		expect(paragraphs).toHaveLength(2);
		// Same typography on both; only the top spacing may differ.
		const typography = (tag: string) =>
			tag.match(/class="([^"]*)"/)![1]!.split(/\s+/).filter((c) => !/^(xs:|laptop:)?mt-/.test(c)).join(' ');
		expect(typography(paragraphs[1]!)).toBe(typography(paragraphs[0]!));
		expect(html).toContain(ABOUT_PAGE_INTRO);
		expect(html).toContain(ABOUT_PAGE_INTRO_MORE);
		expect(html.indexOf(ABOUT_PAGE_INTRO)).toBeLessThan(html.indexOf(ABOUT_PAGE_INTRO_MORE));
	});

	test('Education & Credentials renders its lead-in sentence below the heading, then every line', async () => {
		const html = await render(EducationCredentials);
		expect(html).toContain(escape(EDUCATION_CREDENTIALS_INTRO));
		expect(html.indexOf('</h2>')).toBeLessThan(html.indexOf(escape(EDUCATION_CREDENTIALS_INTRO)));
		expect(html.indexOf(escape(EDUCATION_CREDENTIALS_INTRO))).toBeLessThan(html.indexOf('<ul'));
		for (const item of EDUCATION_CREDENTIALS_ITEMS) expect(html).toContain(escape(item));
	});

	test('Areas of Expertise renders its lead-in sentence below the heading, then every line', async () => {
		const html = await render(AboutExpertise);
		expect(html).toContain(escape(ABOUT_EXPERTISE_INTRO));
		expect(html.indexOf('</h2>')).toBeLessThan(html.indexOf(escape(ABOUT_EXPERTISE_INTRO)));
		expect(html.indexOf(escape(ABOUT_EXPERTISE_INTRO))).toBeLessThan(html.indexOf('<ul'));
		for (const item of ABOUT_EXPERTISE_ITEMS) expect(html).toContain(escape(item));
	});

	test('Treatment Approach renders every paragraph', async () => {
		const html = await render(TreatmentApproach);
		for (const paragraph of TREATMENT_APPROACH_PARAGRAPHS) expect(html).toContain(escape(paragraph));
	});
});
