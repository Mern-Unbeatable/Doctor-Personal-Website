import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { SERVICES_PAGE_LAYOUT, SERVICES_PAGE_TITLE } from '../../lib/services-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ServicesHero.astro'), 'utf8');

describe('ServicesHero', () => {
	test('uses shared mist band and embeds services grid', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('ServicesGrid');
		expect(source).toContain('embedded');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
		expect(source).toContain('id={SERVICES_PAGE_LAYOUT.heroSectionId}');
		expect(SERVICES_PAGE_LAYOUT.heroSectionId).toBe('services-hero');
		expect(SERVICES_PAGE_TITLE).toBe('My Services.');
	});
});
