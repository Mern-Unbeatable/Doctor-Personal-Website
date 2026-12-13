import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ChamberRecord } from '../api/backend';
import { forgetChambers, getChambers, readChambers, toChamber } from './backend';
import { readCharges, removeCharge, saveCharge } from './charges';
import { dayNames, dayNumbers, feeNumber, feeText } from './convert';
import { bodyFromForm, changesFromForm, chargeChanged, emptyChamberForm, formFromChamber, validateChamberForm } from './form';
import { SAMPLE_CHAMBERS, stubBackendChambers } from './test-support';

const record = SAMPLE_CHAMBERS[0]!;
let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-chambers-'));
	vi.stubEnv('CONTENT_DATA_DIR', dir);
	stubBackendChambers();
});
afterEach(async () => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
	forgetChambers();
	await rm(dir, { recursive: true, force: true });
});

describe('conversions', () => {
	test('days: the backend names and the website numbers go both ways', () => {
		expect(dayNumbers(['SATURDAY', 'MONDAY', 'NOPE'])).toEqual([1, 6]);
		expect(dayNames([0, 5])).toEqual(['SUNDAY', 'FRIDAY']);
	});

	test('the fee is a number for the backend and has the taka sign on the website', () => {
		expect(feeText('800')).toBe('৳800');
		expect(feeText('1,200')).toBe('৳1,200');
		expect(feeNumber('৳800')).toBe('800');
		expect(feeNumber('$1,200 Tk')).toBe('1,200');
	});
});

describe('a backend chamber on the website', () => {
	test('has the language, the fee with the sign, the days as numbers and the hours', () => {
		expect(toChamber(record, 'en')).toEqual({ id: 'popular-clinic', name: 'Popular Clinic', address: '120 Market Street, San Francisco, CA', offlineFee: '৳800', schedule: { days: [1, 2, 3, 4, 5], from: '11:00', to: '19:00', slotMinutes: 10 } });
		expect(toChamber(record, 'bn').name).toBe('পপুলার ক্লিনিক');
	});

	test('a missing Bangla address falls back to the English one, and a picture comes along', () => {
		const withPicture: ChamberRecord = { ...record, address: { en: '120 Market Street, San Francisco, CA', bn: '' }, imageUrl: 'https://backend.test/uploads/a.jpg', imageAlt: { en: 'The front', bn: '' } };
		const bn = toChamber(withPicture, 'bn');
		expect(bn.address).toBe('120 Market Street, San Francisco, CA');
		expect(bn.image).toMatchObject({ src: 'https://backend.test/uploads/a.jpg', alt: 'The front' });
	});
});

describe('reading the chambers on the server', () => {
	test('the public list has no hospital charge, the private one has', async () => {
		await saveCharge('popular-clinic', { chargeType: 'fixed', hospitalCharge: '200' });
		const publicOne = (await getChambers('en')).find((chamber) => chamber.id === 'popular-clinic')!;
		expect(publicOne).not.toHaveProperty('hospitalCharge');
		expect(publicOne).not.toHaveProperty('chargeType');
		const privateOne = (await readChambers()).find((chamber) => chamber.id === 'popular-clinic')!;
		expect(privateOne).toMatchObject({ chargeType: 'fixed', hospitalCharge: '200' });
		const fromApi = (await readChambers()).find((chamber) => chamber.id === 'city-care');
		expect(fromApi).not.toMatchObject({ chargeType: 'fixed' });
		forgetChambers();
		stubBackendChambers([{ ...SAMPLE_CHAMBERS[1]!, hospitalCharge: 'FIXED', hospitalChargeAmount: 150 }]);
		const apiCharge = (await readChambers()).find((chamber) => chamber.id === 'city-care')!;
		expect(apiCharge).toMatchObject({ chargeType: 'fixed', hospitalCharge: '150' });
		expect(await getChambers()).toEqual(expect.not.arrayContaining([expect.objectContaining({ hospitalCharge: '150' })]));
	});

	test('in the doctor\'s order, and an empty list when the backend cannot be reached', async () => {
		expect((await getChambers()).map((chamber) => chamber.id)).toEqual(['popular-clinic', 'city-care']);
		forgetChambers();
		vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
		expect(await getChambers()).toEqual([]);
	});
});

describe('the hospital charge kept on this website', () => {
	test('is saved per chamber, checked, and removed with the chamber', async () => {
		expect(await readCharges()).toEqual({});
		expect(await saveCharge('a', { chargeType: 'percent', hospitalCharge: '20' })).toEqual({});
		expect(await saveCharge('b', { chargeType: 'none', hospitalCharge: '500' })).toEqual({});
		expect(await readCharges()).toEqual({ a: { chargeType: 'percent', hospitalCharge: '20' }, b: { chargeType: 'none', hospitalCharge: '' } });
		expect(Object.keys(await saveCharge('a', { chargeType: 'percent', hospitalCharge: '120' }))).toEqual(['hospitalCharge']);
		expect(Object.keys(await saveCharge('a', { chargeType: 'x', hospitalCharge: '1' }))).toEqual(['chargeType']);
		await removeCharge('a');
		expect(Object.keys(await readCharges())).toEqual(['b']);
	});

	test('two quick saves never lose each other', async () => {
		await Promise.all([saveCharge('a', { chargeType: 'fixed', hospitalCharge: '1' }), saveCharge('b', { chargeType: 'fixed', hospitalCharge: '2' }), saveCharge('c', { chargeType: 'fixed', hospitalCharge: '3' })]);
		expect(Object.keys(await readCharges()).sort()).toEqual(['a', 'b', 'c']);
	});
});

describe('the chamber form', () => {
	test('a new chamber starts Monday to Friday, 10:00 to 17:00, with no charge', () => {
		expect(emptyChamberForm()).toMatchObject({ days: [false, true, true, true, true, true, false], opensAt: '10:00', closesAt: '17:00', chargeType: 'none' });
	});

	test('the name is needed in both languages, the address and fee too, and at least one open day', () => {
		expect(Object.keys(validateChamberForm(emptyChamberForm())).sort()).toEqual(['addressEn', 'fee', 'nameBn', 'nameEn']);
		const noDays = { ...emptyChamberForm(), nameEn: 'a', nameBn: 'b', addressEn: 'c', fee: '৳800', days: Array(7).fill(false) };
		expect(Object.keys(validateChamberForm(noDays))).toEqual(['days']);
		expect(Object.keys(validateChamberForm({ ...noDays, days: [true, ...Array(6).fill(false)], opensAt: '17:00', closesAt: '10:00' }))).toEqual(['closesAt']);
		expect(Object.keys(validateChamberForm({ ...noDays, days: [true, ...Array(6).fill(false)], chargeType: 'percent', hospitalCharge: '120' }))).toEqual(['hospitalCharge']);
	});

	test('what is sent to the backend is the backend shape, and an edit sends only what changed', () => {
		const form = formFromChamber(record);
		expect(bodyFromForm(form)).toEqual({ name: { en: 'Popular Clinic', bn: 'পপুলার ক্লিনিক' }, address: { en: '120 Market Street, San Francisco, CA', bn: '১২০ মার্কেট স্ট্রিট, সান ফ্রান্সিসকো, ক্যালিফোর্নিয়া' }, offlineFeeText: '800', openDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'], opensAt: '11:00', closesAt: '19:00' });
		expect(changesFromForm(record, form)).toEqual({});
		expect(changesFromForm(record, { ...form, fee: '৳900', closesAt: '20:00' })).toEqual({ offlineFeeText: '900', closesAt: '20:00' });
		expect(changesFromForm(record, { ...form, days: [true, false, false, false, false, false, true] })).toEqual({ openDays: ['SUNDAY', 'SATURDAY'] });
	});

	test('the charge is only sent when it changed', () => {
		const form = formFromChamber(record, { chargeType: 'fixed', hospitalCharge: '200' });
		expect(chargeChanged(form, { chargeType: 'fixed', hospitalCharge: '200' })).toBe(false);
		expect(chargeChanged({ ...form, hospitalCharge: '250' }, { chargeType: 'fixed', hospitalCharge: '200' })).toBe(true);
		expect(chargeChanged({ ...form, chargeType: 'none' }, { chargeType: 'fixed', hospitalCharge: '200' })).toBe(true);
	});

	test('a fixed hospital charge is read from the chamber and sent as the API keys', () => {
		const saved = { ...record, hospitalCharge: 'FIXED', hospitalChargeAmount: 200 };
		expect(formFromChamber(saved)).toMatchObject({ chargeType: 'fixed', hospitalCharge: '200' });
		expect(changesFromForm(saved, { ...formFromChamber(saved), hospitalCharge: '250' })).toEqual({ hospitalCharge: 'FIXED', hospitalChargeAmount: 250 });
		expect(changesFromForm(saved, { ...formFromChamber(saved), chargeType: 'none', hospitalCharge: '' })).toEqual({ hospitalCharge: null, hospitalChargeAmount: null });
		expect(changesFromForm(record, formFromChamber(record))).toEqual({});
		const none = { ...record, hospitalCharge: 'NONE', hospitalChargeText: 'No charge', hospitalChargeAmount: 0 };
		expect(formFromChamber(none)).toMatchObject({ chargeType: 'none', hospitalCharge: '' });
		expect(changesFromForm(none, formFromChamber(none))).toEqual({});
		const percent = { ...record, hospitalCharge: 'PERCENT', hospitalChargeText: 'Percentage of the amount collected', hospitalChargeAmount: 20 };
		expect(formFromChamber(percent)).toMatchObject({ chargeType: 'percent', hospitalCharge: '20' });
		expect(changesFromForm(percent, formFromChamber(percent))).toEqual({});
		expect(changesFromForm(saved, { ...formFromChamber(saved), chargeType: 'percent', hospitalCharge: '0' })).toEqual({ hospitalCharge: 'PERCENT', hospitalChargeAmount: 0 });
		expect(changesFromForm(saved, { ...formFromChamber(saved), chargeType: 'percent', hospitalCharge: '20' })).toEqual({ hospitalCharge: 'PERCENT', hospitalChargeAmount: 20 });
		expect(changesFromForm(saved, { ...formFromChamber(saved), chargeType: 'percent', hospitalCharge: '100' })).toEqual({ hospitalCharge: 'PERCENT', hospitalChargeAmount: 100 });
		expect(changesFromForm(saved, { ...formFromChamber(saved), chargeType: 'percent', hospitalCharge: '120' })).toEqual({ hospitalCharge: 'PERCENT', hospitalChargeAmount: 120 });
	});
});
