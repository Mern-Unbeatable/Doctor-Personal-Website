import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CONTACT_PAGE_LAYOUT, CONTACT_PAGE_TITLE } from '../../lib/contact-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ContactHero.astro'), 'utf8');

describe('ContactHero', () => {
	test('uses shared mist band and embeds contact cards', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('ContactCards');
		expect(source).toContain('embedded');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
		expect(source).toContain('id={CONTACT_PAGE_LAYOUT.heroSectionId}');
		expect(CONTACT_PAGE_LAYOUT.heroSectionId).toBe('contact-hero');
		expect(CONTACT_PAGE_TITLE).toBe('Contact Me');
	});
});
