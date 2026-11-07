import { describe, expect, test } from 'vitest';
import { FEE_PLANS, FEES_HEADING, FEES_LAYOUT, FEES_SUBTITLE } from './content';

describe('fees content', () => {
	test('exposes Figma heading and subtitle', () => {
		expect(FEES_HEADING).toBe('Consultation Fees');
		expect(FEES_SUBTITLE).toContain('transparent pricing');
	});

	test('defines three pricing plans with middle featured', () => {
		expect(FEE_PLANS).toHaveLength(3);
		expect(FEE_PLANS.map((p) => p.name)).toEqual([
			'Basic Consultation',
			'Standard Care Plan',
			'Comprehensive Care',
		]);
		expect(FEE_PLANS.map((p) => p.price)).toEqual(['$70', '$100', '$120']);
		expect(FEE_PLANS[1].featured).toBe(true);
		for (const plan of FEE_PLANS) {
			expect(plan.features).toHaveLength(4);
			expect(plan.cta.label).toBe('Get Started');
			expect(plan.cta.href).toBe('/book-appointment');
		}
	});

	test('exposes section landmarks', () => {
		expect(FEES_LAYOUT.sectionId).toBe('fees');
		expect(FEES_LAYOUT.headingId).toBe('fees-heading');
	});
});
