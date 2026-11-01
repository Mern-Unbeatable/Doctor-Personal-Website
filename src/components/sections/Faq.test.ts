import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { FAQ_HEADING, FAQ_ITEMS, FAQ_LAYOUT } from '../../lib/faq/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'Faq.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'Faq.astro'), 'utf8');

describe('Faq section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapper).toContain("import Faq from './Faq.svelte'");
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma accordion with native details and closed default', () => {
		expect(source).toContain('id={FAQ_LAYOUT.sectionId}');
		expect(source).toContain('FAQ_HEADING');
		expect(source).toContain('FAQ_ITEMS');
		expect(source).toContain('FAQ_CTA');
		expect(source).toContain('<details');
		expect(source).toContain('group-open:bg-white');
		expect(source).toContain('open:bg-feature');
		expect(source).not.toContain('<details open');
		expect(FAQ_HEADING).toBe('Any Question?');
		expect(FAQ_ITEMS).toHaveLength(4);
		expect(FAQ_LAYOUT.sectionId).toBe('faq');
	});
});
