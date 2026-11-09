import { describe, expect, test } from 'vitest';
import {
	CASE_STUDIES,
	CASE_STUDIES_CARD_CTA,
	CASE_STUDIES_CTA,
	CASE_STUDIES_HEADING,
	CASE_STUDIES_LAYOUT,
	CASE_STUDIES_PAGE,
	CASE_STUDIES_PAGE_PATH,
	CASE_STUDIES_INITIAL_COUNT,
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

	test('defines two home cards and six listing cards', () => {
		expect(CASE_STUDIES).toHaveLength(2);
		expect(CASE_STUDIES.map((c) => c.title)).toEqual([
			'Comprehensive Diabetes Management',
			'Managing Type 2 Diabetes Effectively',
		]);
		expect(CASE_STUDIES_PAGE).toHaveLength(6);
		expect(CASE_STUDIES_PAGE.map((c) => c.title)).toEqual([
			'Comprehensive Diabetes Management',
			'Managing Type 2 Diabetes Effectively',
			'Managing Multiple Chronic Conditions',
			'Preventive Care for Long-Term Wellness',
			'Controlling High Blood Pressure Long-Term',
			'Restoring Energy with Thyroid Care',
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
			'Blood Pressure Control Plan',
			'Thyroid Care Plan',
		]);
		expect(new Set(CASE_STUDIES_PAGE.map((study) => study.plan.heading)).size).toBe(CASE_STUDIES_PAGE.length);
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

	test('the listing first shows four studies; the added two load on request', () => {
		expect(CASE_STUDIES_INITIAL_COUNT).toBe(4);
		expect(CASE_STUDIES_PAGE.length).toBeGreaterThan(CASE_STUDIES_INITIAL_COUNT);
	});

	test('added studies have unique ids and slugs, and a full detail shape', () => {
		const added = CASE_STUDIES_PAGE.slice(CASE_STUDIES_INITIAL_COUNT);
		expect(added.map((s) => s.slug)).toEqual([
			'controlling-high-blood-pressure-long-term',
			'restoring-energy-with-thyroid-care',
		]);
		expect(new Set(CASE_STUDIES_PAGE.map((s) => s.slug)).size).toBe(CASE_STUDIES_PAGE.length);
		expect(new Set(CASE_STUDIES_PAGE.map((s) => s.id)).size).toBe(CASE_STUDIES_PAGE.length);
		for (const s of added) {
			expect(s.sections).toHaveLength(2);
			expect(s.closing).toHaveLength(2);
			expect(s.plan.items.length).toBeGreaterThanOrEqual(6);
		}
	});
});
