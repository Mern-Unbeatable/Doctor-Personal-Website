import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	SERVICES_CARDS,
	SERVICES_HEADING,
	SERVICES_LAYOUT,
} from '../../lib/services/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'MyServices.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'MyServices.astro'), 'utf8');

describe('MyServices section', () => {
	test('is Svelte carousel wired through Astro with client load', () => {
		expect(wrapper).toContain("import MyServices from './MyServices.svelte'");
		expect(wrapper).toContain('client:visible');
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).toContain('scrollByCard');
		expect(source).not.toContain('<style');
	});

	test('renders Figma heading and service cards', () => {
		expect(source).toContain('id={SERVICES_LAYOUT.sectionId}');
		expect(source).toContain('SERVICES_HEADING');
		expect(source).toContain('SERVICES_CARDS');
		expect(source).toContain('bg-feature');
		expect(SERVICES_HEADING.line1).toBe('My');
		expect(SERVICES_HEADING.line2).toBe('Services');
		expect(SERVICES_CARDS.length).toBeGreaterThanOrEqual(2);
		expect(SERVICES_LAYOUT.sectionId).toBe('services');
	});
});
