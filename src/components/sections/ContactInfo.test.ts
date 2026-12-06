import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	CONTACT_HEADING,
	CONTACT_HOURS,
	CONTACT_LAYOUT,
	CONTACT_LOCATION,
	CONTACT_SOCIALS,
	CONTACT_SUBTITLE,
	CONTACT_SUPPORT,
} from '../../lib/contact/content';
import { stubBackendChambers } from '../../lib/chambers/test-support';
import ContactInfo from './ContactInfo.astro';

let html = '';

beforeAll(async () => {
	stubBackendChambers();
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(ContactInfo);
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** Every opening tag carrying the given attribute. */
function allTags(source: string, attribute: string): string[] {
	return source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'gi')) ?? [];
}

describe('ContactInfo: layout', () => {
	test('is a labelled section with the Figma heading and subtitle', () => {
		expect(html).toContain(`id="${CONTACT_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${CONTACT_LAYOUT.headingId}"`);
		expect(html).toContain(CONTACT_HEADING);
		expect(html.replaceAll('&#39;', "'")).toContain(CONTACT_SUBTITLE);
	});

	test('left column is wider than the form column from laptop width', () => {
		expect(openingTag(html, 'data-contact-grid')).toContain('laptop:grid-cols-[1.21fr_1fr]');
	});

	test('heading uses the light mint text color', () => {
		expect(openingTag(html, `id="${CONTACT_LAYOUT.headingId}"`)).toContain('text-surface');
	});

	test('hydrates exactly one appointment form island', () => {
		expect(html.match(/<astro-island/g)).toHaveLength(1);
	});
});

describe('ContactInfo: clinic details panel', () => {
	test('shows hours, location and support details from content', () => {
		expect(html).toContain(CONTACT_HOURS.title);
		// Work Hours lists each chamber with its own days and hours
			expect(html.match(/data-chamber-hours="/g)?.length ?? 0).toBeGreaterThan(0);
			expect(html).toContain('data-contact-hours');
		expect(html).toContain(CONTACT_LOCATION.title);
		expect(html).toContain(CONTACT_LOCATION.lines[0]);
		expect(html).toContain(CONTACT_SUPPORT.title);
	});

	test('column headings and times are regular weight, not bold', () => {
		const headings = allTags(html, 'data-contact-info-heading');
		expect(headings).toHaveLength(3);
		for (const tag of headings) expect(tag).not.toContain('font-bold');
		for (const tag of allTags(html, 'data-contact-hours')) expect(tag).not.toContain('font-bold');
	});

	test('email and phone appear on their own, without "Email:" / "Phone:" labels', () => {
		expect(html).toContain(`href="${CONTACT_SUPPORT.email.href}"`);
		expect(html).toContain(`href="${CONTACT_SUPPORT.phone.href}"`);
		expect(html).toContain(CONTACT_SUPPORT.email.value);
		expect(html).toContain(CONTACT_SUPPORT.phone.value);
		expect(html).not.toContain(CONTACT_SUPPORT.email.label);
		expect(html).not.toContain(CONTACT_SUPPORT.phone.label);
	});

	test('links to every social profile with an accessible name', () => {
		for (const social of CONTACT_SOCIALS) {
			expect(html).toContain(`aria-label="${social.label}"`);
			expect(html).toContain(`href="${social.href}"`);
		}
	});

	test('details panel uses 50px-style generous left padding on laptop', () => {
		expect(openingTag(html, 'data-contact-details')).toContain('laptop:px-12');
	});
});

describe('ContactInfo: form panel', () => {
	test('has the wider Figma side padding on laptop', () => {
		expect(openingTag(html, 'data-contact-form-panel')).toContain('laptop:px-20');
	});
});
