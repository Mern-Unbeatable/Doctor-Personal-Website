import { describe, expect, test } from 'vitest';
import {
	TREATMENT_APPROACH_HEADING,
	TREATMENT_APPROACH_LAYOUT,
	TREATMENT_APPROACH_PARAGRAPHS,
} from './content';

describe('treatment approach content', () => {
	test('exposes Figma heading', () => {
		expect(TREATMENT_APPROACH_HEADING).toBe('Treatment Approach');
	});

	test('has three body paragraphs naming Dr. Thomas, original two first', () => {
		expect(TREATMENT_APPROACH_PARAGRAPHS).toHaveLength(3);
		expect(TREATMENT_APPROACH_PARAGRAPHS[0]).toContain('Dr. Thomas');
		expect(TREATMENT_APPROACH_PARAGRAPHS[1]).toContain('long-term health');
		expect(TREATMENT_APPROACH_PARAGRAPHS[2]).toMatch(/follow-up/i);
		expect(TREATMENT_APPROACH_PARAGRAPHS[2]!.length).toBeGreaterThan(120);
	});

	test('exposes landmark ids', () => {
		expect(TREATMENT_APPROACH_LAYOUT.sectionId).toBe('treatment-approach');
		expect(TREATMENT_APPROACH_LAYOUT.headingId).toBe('treatment-approach-heading');
	});
});
