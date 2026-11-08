import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { CONTACT_FORM, CONTACT_SERVICE_OPTIONS } from '../../lib/contact/content';
import { FORM_FIELD_CLASS } from '../../lib/ui/classes';
import AppointmentForm from './AppointmentForm.svelte';

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(AppointmentForm, { props: { idPrefix: 'test' } });
});

/** Opening tag of the first element whose id matches. */
function tagById(id: string): string {
	const match = html.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`, 'i'));
	if (!match) throw new Error(`missing #${id}`);
	return match[0];
}

describe('FORM_FIELD_CLASS (Figma outlined fields)', () => {
	test('is a transparent field with a thin light outline, not a darker filled box', () => {
		expect(FORM_FIELD_CLASS).toContain('bg-transparent');
		expect(FORM_FIELD_CLASS).toMatch(/\bborder\b/);
		expect(FORM_FIELD_CLASS).toContain('border-white');
		expect(FORM_FIELD_CLASS).not.toContain('bg-ink');
	});
});

describe('AppointmentForm: fields', () => {
	test('renders the five labelled fields with prefixed ids', () => {
		for (const field of ['name', 'email', 'date', 'service', 'message']) {
			expect(html).toContain(`id="test-${field}"`);
			expect(html).toContain(`for="test-${field}"`);
		}
		expect(html.match(/<option/g)).toHaveLength(CONTACT_SERVICE_OPTIONS.length + 1);
	});

	test('text fields use the outlined field style', () => {
		for (const field of ['name', 'email', 'message']) {
			expect(tagById(`test-${field}`)).toContain('bg-transparent');
		}
	});

	test('message box has the Figma minimum height and grows to fill the panel', () => {
		const message = tagById('test-message');
		expect(message).toContain('min-h-32');
		expect(message).toContain('flex-1');
	});

	test('fields are spaced 24px apart', () => {
		expect(html.match(/<form[^>]*>/)![0]).toContain('gap-6');
	});
});

describe('AppointmentForm: submit button', () => {
	const button = () => html.match(/<button[^>]*type="submit"[^>]*>/)![0];

	test('is a compact dark button with a small radius and regular-weight label', () => {
		expect(button()).toContain('bg-brand');
		expect(button()).toContain('rounded-lg');
		expect(button()).toContain('font-normal');
		expect(button()).not.toContain('text-[1.125rem]');
	});

	test('keeps the Figma label with an inline arrow', () => {
		expect(html).toContain(CONTACT_FORM.submitLabel);
		const afterButton = html.slice(html.indexOf('type="submit"'));
		expect(afterButton.slice(0, afterButton.indexOf('</button>'))).toContain('<svg');
	});
});
