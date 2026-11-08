import { describe, expect, test } from 'vitest';
import { FEE_PLANS, FEES_HEADING, FEES_LAYOUT, FEES_SUBTITLE, splitPrice } from './content';

describe('splitPrice', () => {
	test('separates the currency symbol from the amount', () => {
		expect(splitPrice('$70')).toEqual({ currency: '$', amount: '70' });
		expect(splitPrice('$120')).toEqual({ currency: '$', amount: '120' });
	});

	test('keeps a price without a currency symbol intact', () => {
		expect(splitPrice('70')).toEqual({ currency: '', amount: '70' });
	});

	test('every plan price can be split into a symbol and digits', () => {
		for (const plan of FEE_PLANS) {
			const { currency, amount } = splitPrice(plan.price);
			expect(currency).toBe('$');
			expect(amount).toMatch(/^\d+$/);
		}
	});
});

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
