import { describe, expect, test } from 'vitest';
import {
	CASE_STUDIES,
	CASE_STUDIES_CARD_CTA,
	CASE_STUDIES_CTA,
	CASE_STUDIES_HEADING,
	CASE_STUDIES_LAYOUT,
	CASE_STUDIES_PAGE,
	CASE_STUDIES_PAGE_PATH,
	CASE_STUDIES_SHOW_MORE,
} from './content';

describe('case studies content', () => {
	test('exposes Figma heading and CTAs', () => {
		expect(CASE_STUDIES_HEADING).toBe('Case Study');
		expect(CASE_STUDIES_CTA.label).toBe('More Case Study');
		expect(CASE_STUDIES_CTA.href).toBe(CASE_STUDIES_PAGE_PATH);
		expect(CASE_STUDIES_PAGE_PATH).toBe('/case-study');
		expect(CASE_STUDIES_CARD_CTA).toBe('Full Case Study');
		expect(CASE_STUDIES_SHOW_MORE).toBe('Show More');
	});

	test('defines two home cards and four listing cards', () => {
		expect(CASE_STUDIES).toHaveLength(2);
		expect(CASE_STUDIES.map((c) => c.title)).toEqual([
			'Comprehensive Diabetes Management',
			'Managing Type 2 Diabetes Effectively',
		]);
		expect(CASE_STUDIES_PAGE).toHaveLength(4);
		expect(CASE_STUDIES_PAGE.map((c) => c.title)).toEqual([
			'Comprehensive Diabetes Management',
			'Managing Type 2 Diabetes Effectively',
			'Managing Multiple Chronic Conditions',
			'Preventive Care for Long-Term Wellness',
		]);
		for (const study of CASE_STUDIES_PAGE) {
			expect(study.href).toBe(`${CASE_STUDIES_PAGE_PATH}#${study.id}`);
		}
	});

	test('exposes section landmarks', () => {
		expect(CASE_STUDIES_LAYOUT.sectionId).toBe('case-studies');
		expect(CASE_STUDIES_LAYOUT.headingId).toBe('case-studies-heading');
		expect(CASE_STUDIES_LAYOUT.pageSectionId).toBe('case-study-page');
	});
});
