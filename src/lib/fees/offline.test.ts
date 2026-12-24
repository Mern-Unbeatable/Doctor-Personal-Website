import { describe, expect, test } from 'vitest';
import { chamberOfPlan } from './chamber-link';
import { chamberBookingHref, offlineCards } from './offline';
import { FEE_PLANS, ONLINE_FEE_PLANS, SAMPLE_CHAMBERS, SQUARE_PLAN } from './sample';

const PLANS = [SQUARE_PLAN, ...FEE_PLANS, ...ONLINE_FEE_PLANS];

describe('offline cards (one per chamber on the pricing section)', () => {
	test('the price, place and hours are the chamber’s own, never the fee plan’s price', () => {
		const cards = offlineCards(SAMPLE_CHAMBERS, PLANS, 'en');
		expect(cards.map((card) => [card.chamberId, card.name, card.address, card.price])).toEqual([
			['square', 'Square Hospital', 'Panthapath, Dhaka', '৳2000'],
			['united', 'United Hospital', 'Gulshan, Dhaka', '৳2500'],
		]);
		expect(cards[0]!.days).toBe('Sun to Wed');
		expect(cards[0]!.hours).toBe('5:00 PM - 9:00 PM');
		expect(cards[0]!.price).not.toBe(SQUARE_PLAN.price);
	});

	test('each chamber shows the words of its own plan only', () => {
		const [square, united] = offlineCards(SAMPLE_CHAMBERS, PLANS, 'en');
		expect(square!.features).toEqual(SQUARE_PLAN.features);
		expect(square!.cta.label).toBe(SQUARE_PLAN.cta.label);
		expect(united!.features).toEqual([]);
	});

	test('a hidden plan is not shown on its chamber’s card', () => {
		const [square] = offlineCards(SAMPLE_CHAMBERS, [{ ...SQUARE_PLAN, active: false }], 'en');
		expect(square!.features).toEqual([]);
	});

	test('a chamber without a plan still shows, with the usual words', () => {
		const [card] = offlineCards(SAMPLE_CHAMBERS, ONLINE_FEE_PLANS, 'bn');
		expect(card!.price).toBe('৳2000');
		expect(card!.period).toBe('প্রতি ভিজিট');
		expect(card!.cta.label).toBe('অ্যাপয়েন্টমেন্ট বুক করুন');
		expect(card!.features).toEqual([]);
	});

	test('on the Bangla page the plan is still found by the English name', () => {
		const bnChambers = SAMPLE_CHAMBERS.map((chamber) => ({ ...chamber, name: 'স্কয়ার হাসপাতাল', nameEn: chamber.name }));
		const [square] = offlineCards(bnChambers, [{ ...SQUARE_PLAN, name: 'স্কয়ার হাসপাতাল' }], 'bn');
		expect(square!.features).toEqual(SQUARE_PLAN.features);
	});

	test('the button opens the booking form with that chamber chosen, in the visitor’s language', () => {
		expect(chamberBookingHref('square', 'en')).toBe('/book-appointment?chamber=square#contact-info');
		expect(chamberBookingHref('square', 'bn')).toBe('/bn/book-appointment?chamber=square#contact-info');
	});

	test('a chamber without a fee is left out', () => {
		expect(offlineCards([{ ...SAMPLE_CHAMBERS[0]!, offlineFee: '' }], PLANS, 'en')).toEqual([]);
	});
});

describe('which chamber a plan belongs to', () => {
	const chambers = [
		{ id: 'square', nameEn: 'Square Hospital' },
		{ id: 'united', nameEn: 'United Hospital' },
	];

	test('the English name, ignoring case and extra spaces', () => {
		expect(chamberOfPlan({ nameEn: '  square   hospital ' }, chambers)?.id).toBe('square');
		expect(chamberOfPlan({ nameEn: 'Labaid' }, chambers)).toBeUndefined();
		expect(chamberOfPlan({ nameEn: '' }, chambers)).toBeUndefined();
	});

	test('a chamberId from the backend wins over the name', () => {
		expect(chamberOfPlan({ chamberId: 'united', nameEn: 'Square Hospital' }, chambers)?.id).toBe('united');
	});
});
