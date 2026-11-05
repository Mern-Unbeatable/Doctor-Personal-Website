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
			expect(study.href).toBe(`${CASE_STUDIES_PAGE_PATH}/${study.slug}`);
			expect(study.sections.map((section) => section.heading)).toEqual([
				'Patient Background',
				'Challenge',
			]);
			expect(study.plan.lead.length).toBeGreaterThan(80);
			expect(study.plan.items.length).toBeGreaterThanOrEqual(6);
			expect(study.closing.map((section) => section.heading)).toEqual(['Outcome', 'Conclusion']);
			for (const section of [...study.sections, ...study.closing]) {
				expect(section.body.length).toBeGreaterThan(80);
				expect(section.more.length).toBeGreaterThan(80);
			}
		}
		expect(CASE_STUDIES_PAGE.map((study) => study.plan.heading)).toEqual([
			'Diabetes Management Plan',
			'Type 2 Treatment Plan',
			'Chronic Care Plan',
			'Prevention Plan',
		]);
		expect(new Set(CASE_STUDIES_PAGE.map((study) => study.plan.heading)).size).toBe(4);
		expect(CASE_STUDIES_PAGE[1]?.slug).toBe('managing-type-2-diabetes-effectively');
		expect(CASE_STUDIES_PAGE[1]?.sections[0]?.body).toContain('ongoing fatigue');
		expect(CASE_STUDIES_PAGE[1]?.closing[0]?.body).toContain('improved blood sugar control');
		expect(CASE_STUDIES_PAGE[1]?.closing[1]?.body).toContain('early intervention');
	});

	test('exposes section landmarks', () => {
		expect(CASE_STUDIES_LAYOUT.sectionId).toBe('case-studies');
		expect(CASE_STUDIES_LAYOUT.headingId).toBe('case-studies-heading');
		expect(CASE_STUDIES_LAYOUT.pageSectionId).toBe('case-study-page');
		expect(CASE_STUDIES_LAYOUT.detailSectionId).toBe('case-study-detail');
	});
});
