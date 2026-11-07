import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CONTACT_FORM, CONTACT_HEADING, CONTACT_LAYOUT } from '../../lib/contact/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ContactInfo.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'ContactInfo.astro'), 'utf8');

describe('ContactInfo section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapper).toContain("import ContactInfo from './ContactInfo.svelte'");
		expect(wrapper).toContain('client:visible');
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma contact form and clinic details', () => {
		expect(source).toContain('id={CONTACT_LAYOUT.sectionId}');
		expect(source).toContain('CONTACT_HEADING');
		expect(source).toContain('CONTACT_HOURS');
		expect(source).toContain('CONTACT_SOCIALS');
		expect(source).toContain('CONTACT_FORM.submitLabel');
		expect(source).toContain('bg-feature');
		expect(source).toContain('min-[1020px]:grid-cols-2');
		expect(CONTACT_HEADING).toBe('Contact Info');
		expect(CONTACT_FORM.submitLabel).toBe('Book Appointment');
		expect(CONTACT_LAYOUT.sectionId).toBe('contact');
	});
});
