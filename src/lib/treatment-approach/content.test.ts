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

	test('has two body paragraphs naming Dr. Kamrul', () => {
		expect(TREATMENT_APPROACH_PARAGRAPHS).toHaveLength(2);
		expect(TREATMENT_APPROACH_PARAGRAPHS[0]).toContain('Dr. Kamrul');
		expect(TREATMENT_APPROACH_PARAGRAPHS[1]).toContain('long-term health');
	});

	test('exposes landmark ids', () => {
		expect(TREATMENT_APPROACH_LAYOUT.sectionId).toBe('treatment-approach');
		expect(TREATMENT_APPROACH_LAYOUT.headingId).toBe('treatment-approach-heading');
	});
});
