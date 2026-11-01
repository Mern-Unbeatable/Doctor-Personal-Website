import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CASE_STUDIES, CASE_STUDIES_HEADING, CASE_STUDIES_LAYOUT } from '../../lib/case-studies/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'CaseStudies.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'CaseStudies.astro'), 'utf8');

describe('CaseStudies section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapper).toContain("import CaseStudies from './CaseStudies.svelte'");
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma case study cards and header CTA', () => {
		expect(source).toContain('id={CASE_STUDIES_LAYOUT.sectionId}');
		expect(source).toContain('CASE_STUDIES_HEADING');
		expect(source).toContain('CASE_STUDIES_CTA');
		expect(source).toContain('CASE_STUDIES_CARD_CTA');
		expect(source).toContain('min-[768px]:grid-cols-2');
		expect(source).toContain('bg-feature');
		expect(CASE_STUDIES_HEADING).toBe('Case Study');
		expect(CASE_STUDIES).toHaveLength(2);
		expect(CASE_STUDIES_LAYOUT.sectionId).toBe('case-studies');
	});
});
