import { describe, expect, test } from 'vitest';
import {
	CASE_STUDIES,
	CASE_STUDIES_CARD_CTA,
	CASE_STUDIES_CTA,
	CASE_STUDIES_HEADING,
	CASE_STUDIES_LAYOUT,
} from './content';

describe('case studies content', () => {
	test('exposes Figma heading and CTAs', () => {
		expect(CASE_STUDIES_HEADING).toBe('Case Study');
		expect(CASE_STUDIES_CTA.label).toBe('More Case Study');
		expect(CASE_STUDIES_CARD_CTA).toBe('Full Case Study');
	});

	test('defines two case study cards', () => {
		expect(CASE_STUDIES).toHaveLength(2);
		expect(CASE_STUDIES.map((c) => c.title)).toEqual([
			'Comprehensive Diabetes Management',
			'Managing Type 2 Diabetes Effectively',
		]);
	});

	test('exposes section landmarks', () => {
		expect(CASE_STUDIES_LAYOUT.sectionId).toBe('case-studies');
		expect(CASE_STUDIES_LAYOUT.headingId).toBe('case-studies-heading');
	});
});
