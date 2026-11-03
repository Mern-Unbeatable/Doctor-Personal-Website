import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	TREATMENT_APPROACH_HEADING,
	TREATMENT_APPROACH_LAYOUT,
	TREATMENT_APPROACH_PARAGRAPHS,
} from '../../lib/treatment-approach/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'TreatmentApproach.astro'), 'utf8');

describe('TreatmentApproach', () => {
	test('uses shared container and content tokens', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('TREATMENT_APPROACH_HEADING');
		expect(source).toContain('TREATMENT_APPROACH_PARAGRAPHS');
		expect(source).toContain('id={TREATMENT_APPROACH_LAYOUT.sectionId}');
	});

	test('matches Figma text-block composition', () => {
		expect(TREATMENT_APPROACH_HEADING).toBe('Treatment Approach');
		expect(TREATMENT_APPROACH_PARAGRAPHS).toHaveLength(2);
		expect(TREATMENT_APPROACH_LAYOUT.sectionId).toBe('treatment-approach');
		expect(source).toContain('bg-surface');
		expect(source).toContain('w-full');
		expect(source).toContain('text-[clamp(1.1875rem,2vw,1.5rem)]');
	});
});
