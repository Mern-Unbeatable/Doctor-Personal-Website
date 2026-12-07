import { describe, expect, test } from 'vitest';
import { FEES_HEADING, FEES_LAYOUT, FEES_SUBTITLE, PACKAGE_CATEGORIES, categoryOf, plansByCategory, splitPrice } from './content';
import { FEE_PLANS, ONLINE_FEE_PLANS } from './sample';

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
			expect(currency).toBe('৳');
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
		expect(FEE_PLANS.map((p) => p.price)).toEqual(['৳800', '৳1000', '৳1200']);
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

describe('packages: offline and online', () => {
	test('there are two categories, offline first', () => {
		expect([...PACKAGE_CATEGORIES]).toEqual(['offline', 'online']);
	});

	test('the built-in plans are the offline packages, and a plan without a category counts as offline', () => {
		for (const plan of FEE_PLANS) expect(categoryOf(plan)).toBe('offline');
		expect(categoryOf({ ...FEE_PLANS[0]!, category: undefined })).toBe('offline');
	});

	test('there are online packages too, exactly one highlighted', () => {
		expect(ONLINE_FEE_PLANS.length).toBeGreaterThanOrEqual(3);
		for (const plan of ONLINE_FEE_PLANS) {
			expect(categoryOf(plan)).toBe('online');
			expect(plan.features.length).toBeGreaterThan(0);
			expect(splitPrice(plan.price).amount).toMatch(/^\d+$/);
		}
		expect(ONLINE_FEE_PLANS.filter((plan) => plan.featured)).toHaveLength(1);
		const ids = [...FEE_PLANS, ...ONLINE_FEE_PLANS].map((plan) => plan.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('plansByCategory returns only that category, in the saved order, and leaves out inactive ones', () => {
		const all = [...FEE_PLANS, ...ONLINE_FEE_PLANS];
		expect(plansByCategory(all, 'offline').map((plan) => plan.id)).toEqual(FEE_PLANS.map((plan) => plan.id));
		expect(plansByCategory(all, 'online').map((plan) => plan.id)).toEqual(ONLINE_FEE_PLANS.map((plan) => plan.id));
		const paused = all.map((plan, index) => (index === 0 ? { ...plan, active: false } : plan));
		expect(plansByCategory(paused, 'offline').map((plan) => plan.id)).not.toContain(FEE_PLANS[0]!.id);
		expect(plansByCategory(paused, 'online')).toHaveLength(ONLINE_FEE_PLANS.length);
	});

	test('a plan can carry a description and a duration, which are optional', () => {
		const plan = { ...FEE_PLANS[0]!, description: 'A first visit', duration: '30 minutes' };
		expect(plan.description).toBe('A first visit');
		expect(FEE_PLANS[0]!.description).toBeUndefined();
	});
});
