import { describe, expect, test } from 'vitest';
import type { FeeRecord } from '../api/backend';
import { durationLabel, priceLabel, toFeePlan } from './convert';
import { bodyFromForm, changesFromForm, emptyFeeForm, feeEditorHref, feeListFilter, feeListHref, formFromFee, priceOf, validateFeeForm, withChamber } from './form';

const record: FeeRecord = {
	id: 'f1',
	doctorId: 'd',
	name: { en: 'Basic Consultation', bn: 'সাধারণ পরামর্শ' },
	type: 'OFFLINE',
	priceText: '800',
	perLabel: { en: 'per visit', bn: 'প্রতি ভিজিট' },
	shortDescription: { en: 'In-person', bn: '' },
	duration: null,
	highlighted: true,
	showOnWebsite: true,
	listHeading: null,
	includedItems: [{ en: 'Advice', bn: 'পরামর্শ' }, { en: 'Prescription', bn: '' }],
	buttonText: null,
	hasBangla: true,
	sortOrder: 0,
	createdAt: '',
	updatedAt: '',
};

describe('toFeePlan', () => {
	test('reads the English, with the website defaults for a missing heading and button', () => {
		expect(toFeePlan(record, 'en')).toEqual({
			id: 'f1',
			category: 'offline',
			name: 'Basic Consultation',
			description: 'In-person',
			price: '৳800',
			period: 'per visit',
			featured: true,
			includesLabel: "What's included:",
			features: ['Advice', 'Prescription'],
			cta: { label: 'Book Appointment', href: '/book-appointment' },
			nameEn: 'Basic Consultation',
		});
	});

	test('reads the Bangla, and the English where the Bangla is empty', () => {
		const plan = toFeePlan(record, 'bn');
		expect(plan.name).toBe('সাধারণ পরামর্শ');
		expect(plan.description).toBe('In-person');
		expect(plan.features).toEqual(['পরামর্শ', 'Prescription']);
		expect(plan.cta).toEqual({ label: 'অ্যাপয়েন্টমেন্ট বুক করুন', href: '/bn/book-appointment' });
	});

	test('the included heading stays the fixed website line for offline and online', () => {
		const heading = { en: 'Included', bn: 'অন্তর্ভুক্ত' };
		expect(toFeePlan({ ...record, listHeading: heading }, 'en').includesLabel).toBe("What's included:");
		expect(toFeePlan({ ...record, type: 'ONLINE', listHeading: heading }, 'en').includesLabel).toBe("What's included:");
		expect(toFeePlan({ ...record, listHeading: heading }, 'bn').includesLabel).toBe('যা যা থাকছে:');
	});

	test('a plan the doctor hides is inactive, and an online one is online', () => {
		expect(toFeePlan({ ...record, showOnWebsite: false }, 'en').active).toBe(false);
		expect(toFeePlan({ ...record, type: 'ONLINE' }, 'en').category).toBe('online');
	});

	test('the price gets one taka sign', () => {
		expect(priceLabel('80')).toBe('৳80');
		expect(priceLabel('$80')).toBe('৳80');
		expect(priceLabel('৳80')).toBe('৳80');
	});
});

describe('the fee form', () => {
	test('needs the English name, a numeric price and one included item', () => {
		expect(Object.keys(validateFeeForm(emptyFeeForm('online'))).sort()).toEqual(['itemsEn', 'nameEn', 'price']);
		expect(validateFeeForm({ ...emptyFeeForm('online'), nameEn: 'A', price: 'abc', itemsEn: 'x' }).price).toBeTruthy();
		expect(validateFeeForm({ ...emptyFeeForm('online'), nameEn: 'A', price: '৳ ৮০০', itemsEn: 'x' })).toEqual({});
		expect(validateFeeForm({ ...emptyFeeForm('online'), nameEn: 'A', price: '5', itemsEn: 'x', itemsBn: 'a\nb' }).itemsBn).toBeTruthy();
	});

	test('an Offline plan needs its chamber, whose name and fee fill the plan', () => {
		expect(validateFeeForm({ ...emptyFeeForm('offline'), itemsEn: 'x' }).chamber).toBeTruthy();
		const form = withChamber({ ...emptyFeeForm('offline'), itemsEn: 'Check-up' }, { id: 'square', name: { en: 'Square Hospital', bn: 'স্কয়ার হাসপাতাল' }, offlineFeeText: '2000' });
		expect(form).toMatchObject({ chamberId: 'square', nameEn: 'Square Hospital', nameBn: 'স্কয়ার হাসপাতাল', price: '2000' });
		expect(validateFeeForm(form)).toEqual({});
		expect(bodyFromForm(form)).toMatchObject({ name: { en: 'Square Hospital', bn: 'স্কয়ার হাসপাতাল' }, type: 'OFFLINE', priceText: '2000' });
		expect(bodyFromForm(form)).not.toHaveProperty('chamberId');
	});

	test('a plain number in duration becomes "10 minutes" (or Bangla "১০ মিনিট"); full text stays as written', () => {
		expect(durationLabel('10', 'en')).toBe('10 minutes');
		expect(durationLabel('1', 'en')).toBe('1 minute');
		expect(durationLabel('15', 'bn')).toBe('১৫ মিনিট');
		expect(durationLabel('২০', 'en')).toBe('20 minutes');
		expect(durationLabel('30 minutes per patient', 'en')).toBe('30 minutes per patient');
		expect(durationLabel('', 'en')).toBe('');
	});

	test('the price is kept as digits', () => {
		expect(priceOf('৳ 800')).toBe('800');
		expect(priceOf('$1,200')).toBe('1200');
		expect(priceOf('৮০০')).toBe('800');
		expect(priceOf('free')).toBe('');
	});

	test('a new plan is sent with the "per" words of its type and the default button', () => {
		const form = { ...emptyFeeForm('online'), nameEn: 'Video visit', price: '500', itemsEn: 'Video call\nNotes', itemsBn: 'ভিডিও কল' };
		expect(bodyFromForm(form)).toEqual({
			name: { en: 'Video visit', bn: '' },
			type: 'ONLINE',
			priceText: '500',
			perLabel: { en: 'per session', bn: 'প্রতি সেশন' },
			highlighted: false,
			showOnWebsite: true,
			includedItems: [{ en: 'Video call', bn: 'ভিডিও কল' }, { en: 'Notes', bn: '' }],
			buttonText: { en: 'Book Appointment', bn: 'অ্যাপয়েন্টমেন্ট বুক করুন' },
		});
	});

	test('saving a fee returns to the tab that was open', () => {
		expect(feeListFilter('')).toBe('all');
		expect(feeListFilter('?filter=OFFLINE')).toBe('OFFLINE');
		expect(feeListFilter('?filter=ONLINE')).toBe('ONLINE');
		expect(feeListFilter('?filter=other')).toBe('all');
		expect(feeListHref('all')).toBe('/dashboard/fees');
		expect(feeListHref('OFFLINE')).toBe('/dashboard/fees?filter=OFFLINE');
		expect(feeEditorHref('basic', 'ONLINE')).toBe('/dashboard/fees/basic?filter=ONLINE');
		expect(feeEditorHref(null, 'all')).toBe('/dashboard/fees/new');
	});

	test('editing sends only what changed, and a cleared description is sent as null', () => {
		const form = formFromFee(record);
		expect(changesFromForm(record, form)).toEqual({});
		expect(changesFromForm(record, { ...form, priceText: undefined, price: '900', highlighted: false } as never)).toEqual({ priceText: '900', highlighted: false });
		expect(changesFromForm(record, { ...form, descriptionEn: '' })).toEqual({ shortDescription: null });
		expect(changesFromForm(record, { ...form, itemsEn: 'Advice' })).toEqual({ includedItems: [{ en: 'Advice', bn: 'পরামর্শ' }] });
	});
});
