import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	EXPERTISE_CARDS,
	EXPERTISE_CTA,
	EXPERTISE_HEADING,
	EXPERTISE_LAYOUT,
} from '../../lib/expertise/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'AreasOfExpertise.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'AreasOfExpertise.astro'), 'utf8');

describe('AreasOfExpertise section', () => {
	test('is Svelte + Tailwind wired through Astro with h-screen', () => {
		expect(wrapper).toContain("import AreasOfExpertise from './AreasOfExpertise.svelte'");
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).toContain('h-screen');
		expect(source).toContain('min-h-screen');
		expect(source).not.toContain('<style');
	});

	test('renders Figma heading, See More CTA, and three cards', () => {
		expect(source).toContain('id={EXPERTISE_LAYOUT.sectionId}');
		expect(source).toContain('EXPERTISE_HEADING');
		expect(source).toContain('EXPERTISE_CTA');
		expect(source).toContain('EXPERTISE_CARDS');
		expect(source).toContain('min-[1020px]:grid-cols-3');
		expect(source).toContain('bg-feature');
		expect(EXPERTISE_HEADING).toBe('Areas of Expertise');
		expect(EXPERTISE_CTA.label).toBe('See More');
		expect(EXPERTISE_CTA.href).toBe('/areas-of-expertise');
		expect(EXPERTISE_CARDS).toHaveLength(3);
		expect(EXPERTISE_LAYOUT.sectionId).toBe('expertise');
	});
});
