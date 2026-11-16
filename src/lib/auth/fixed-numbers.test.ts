import { describe, expect, test } from 'vitest';
import { FIXED_NUMBERS, orFixed } from './fixed-numbers';
import { resolvePhoneLogin } from './phone-login';
import { seedCompounders } from '../staff/server-store';

describe('fixed numbers', () => {
	test('a setting that is missing or empty gives the fixed number, a real setting wins', () => {
		expect(orFixed(undefined, FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed('', FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed('   ', FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed(' +8801700000000 ', FIXED_NUMBERS.patient)).toBe('+8801700000000');
	});

	test('with no settings at all, only the three fixed numbers sign in, each to its own dashboard', () => {
		const settings = { doctorPhone: orFixed(undefined, FIXED_NUMBERS.doctor), patientPhone: orFixed(undefined, FIXED_NUMBERS.patient), compounders: seedCompounders({}) };
		const roleOf = (phone: string) => resolvePhoneLogin(settings, phone, '123456', 'admin@gmail.com');
		expect(roleOf('+8801680092066')).toMatchObject({ ok: true, role: 'admin' });
		expect(roleOf('+8801771771916')).toMatchObject({ ok: true, role: 'compounder' });
		expect(roleOf('+8801680092067')).toMatchObject({ ok: true, role: 'patient' });
		for (const stranger of ['+8801771771915', '+8801999999999', '+15550100']) expect(roleOf(stranger)).toEqual({ ok: false, reason: 'unregistered' });
	});
});
