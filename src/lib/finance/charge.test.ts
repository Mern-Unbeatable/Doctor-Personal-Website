import { describe, expect, test } from 'vitest';
import { takaPrice, chargeFor, chargeNumber, chargeProblems, describeRule, hospitalNameOf, netOf, ruleOf } from './charge';

describe('the hospital charge rule', () => {
	test('a chamber with no rule, a rule of none, or an unreadable amount takes no charge', () => {
		expect(ruleOf(undefined)).toEqual({ type: 'none', value: 0 });
		expect(ruleOf({})).toEqual({ type: 'none', value: 0 });
		expect(ruleOf({ chargeType: 'none', hospitalCharge: '200' })).toEqual({ type: 'none', value: 0 });
		expect(ruleOf({ chargeType: 'fixed', hospitalCharge: 'abc' })).toEqual({ type: 'none', value: 0 });
		expect(ruleOf({ chargeType: 'fixed', hospitalCharge: '0' })).toEqual({ type: 'none', value: 0 });
		expect(ruleOf({ chargeType: 'weekly', hospitalCharge: '5' })).toEqual({ type: 'none', value: 0 });
	});

	test('a fixed amount is the same for every patient, whatever was collected', () => {
		const rule = ruleOf({ chargeType: 'fixed', hospitalCharge: '$200' });
		expect(rule).toEqual({ type: 'fixed', value: 200 });
		expect(chargeFor(rule, 1000)).toBe(200);
		expect(chargeFor(rule, 500)).toBe(200);
	});

	test('a percentage follows what was collected, to the cent', () => {
		const rule = ruleOf({ chargeType: 'percent', hospitalCharge: '20%' });
		expect(rule).toEqual({ type: 'percent', value: 20 });
		expect(chargeFor(rule, 1000)).toBe(200);
		expect(chargeFor(rule, 750)).toBe(150);
		expect(chargeFor({ type: 'percent', value: 12.5 }, 333)).toBe(41.63);
		expect(ruleOf({ chargeType: 'percent', hospitalCharge: '0' })).toEqual({ type: 'percent', value: 0 });
		expect(ruleOf({ chargeType: 'percent', hospitalCharge: '100' })).toEqual({ type: 'percent', value: 100 });
		expect(chargeFor(ruleOf({ chargeType: 'percent', hospitalCharge: '0' }), 1000)).toBe(0);
	});

	test('no charge takes nothing, and the net is what is left, to the cent', () => {
		expect(chargeFor({ type: 'none', value: 0 }, 900)).toBe(0);
		expect(netOf(1000, 200)).toBe(800);
		expect(netOf(333, 41.63)).toBe(291.37);
		expect(netOf(0.3, 0.1)).toBe(0.2);
	});

	test('the amount is read from what was typed', () => {
		expect(chargeNumber('200')).toBe(200);
		expect(chargeNumber('$1,250.50')).toBe(1250.5);
		expect(chargeNumber('12.5%')).toBe(12.5);
		expect(chargeNumber('1.234')).toBeNaN();
		expect(chargeNumber('')).toBeNaN();
		expect(chargeNumber('ten')).toBeNaN();
	});

	test('the rule is put in words, and a chamber is the hospital: it is called by the chamber name', () => {
		expect(describeRule({ type: 'none', value: 0 })).toBe('No charge');
		expect(describeRule({ type: 'fixed', value: 200 }, '$')).toBe('$200 for each patient');
		expect(describeRule({ type: 'percent', value: 12.5 })).toBe('12.5% of the amount collected');
		expect(hospitalNameOf({ name: 'Popular Clinic' })).toBe('Popular Clinic');
	});

	test('the chamber form asks for an amount only when there is a charge, and refuses a bad one', () => {
		expect(chargeProblems('none', '')).toEqual({});
		expect(chargeProblems('', '')).toEqual({});
		expect(chargeProblems('fixed', '')).toHaveProperty('hospitalCharge');
		expect(chargeProblems('fixed', '200')).toEqual({});
		expect(chargeProblems('fixed', '0')).toHaveProperty('hospitalCharge');
		expect(chargeProblems('fixed', '12.345')).toHaveProperty('hospitalCharge');
		expect(chargeProblems('percent', '0')).toEqual({});
		expect(chargeProblems('percent', '20')).toEqual({});
		expect(chargeProblems('percent', '100')).toEqual({});
		expect(chargeProblems('percent', '101')).toHaveProperty('hospitalCharge');
		expect(chargeProblems('percent', '-1')).toHaveProperty('hospitalCharge');
		expect(chargeProblems('percent', 'many')).toHaveProperty('hospitalCharge');
	});
});

describe('every price is kept in taka', () => {
	test('a dollar sign, USD, Tk, BDT or taka all become the taka sign, and the amount stays', () => {
		expect(takaPrice('$70')).toBe('৳70');
		expect(takaPrice('USD 1,200')).toBe('৳1,200');
		expect(takaPrice('800 Tk')).toBe('৳800');
		expect(takaPrice('BDT 600.50')).toBe('৳600.50');
		expect(takaPrice('৳1000')).toBe('৳1000');
		expect(takaPrice('  900  ')).toBe('৳900');
	});

	test('text with no number is left as typed', () => {
		expect(takaPrice('Free')).toBe('Free');
		expect(takaPrice('')).toBe('');
	});
});
