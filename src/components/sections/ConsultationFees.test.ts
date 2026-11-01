import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { FEE_PLANS, FEES_HEADING, FEES_LAYOUT } from '../../lib/fees/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ConsultationFees.svelte'), 'utf8');
const wrapper = readFileSync(join(dir, 'ConsultationFees.astro'), 'utf8');

describe('ConsultationFees section', () => {
	test('is Svelte + Tailwind wired through Astro', () => {
		expect(wrapper).toContain("import ConsultationFees from './ConsultationFees.svelte'");
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).not.toContain('<style');
	});

	test('renders Figma pricing plans with featured middle card', () => {
		expect(source).toContain('id={FEES_LAYOUT.sectionId}');
		expect(source).toContain('FEES_HEADING');
		expect(source).toContain('FEE_PLANS');
		expect(source).toContain('min-[1020px]:grid-cols-3');
		expect(source).toContain('bg-surface');
		expect(source).toContain('border-card-border');
		expect(FEES_HEADING).toBe('Consultation Fees');
		expect(FEE_PLANS).toHaveLength(3);
		expect(FEE_PLANS[1].featured).toBe(true);
		expect(FEES_LAYOUT.sectionId).toBe('fees');
	});
});
