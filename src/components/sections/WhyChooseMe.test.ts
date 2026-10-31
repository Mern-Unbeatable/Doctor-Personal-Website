import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	WHY_CHOOSE_FEATURES,
	WHY_CHOOSE_HEADING,
	WHY_CHOOSE_LAYOUT,
} from '../../lib/why-choose/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'WhyChooseMe.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'WhyChooseMe.astro'), 'utf8');

describe('WhyChooseMe section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapper).toContain("import WhyChooseMe from './WhyChooseMe.svelte'");
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma landmark, heading, and four feature cards', () => {
		expect(source).toContain('id={WHY_CHOOSE_LAYOUT.sectionId}');
		expect(source).toContain('WHY_CHOOSE_HEADING');
		expect(source).toContain('WHY_CHOOSE_FEATURES');
		expect(source).toContain('bg-feature');
		expect(source).toContain('min-[1020px]:grid-cols-4');
		expect(WHY_CHOOSE_HEADING).toBe('Why Choose Me');
		expect(WHY_CHOOSE_FEATURES).toHaveLength(4);
		expect(WHY_CHOOSE_LAYOUT.sectionId).toBe('why-choose');
	});
});
