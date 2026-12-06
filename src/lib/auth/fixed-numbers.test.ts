import { describe, expect, test } from 'vitest';
import { FIXED_NUMBERS, orFixed } from './fixed-numbers';

describe('fixed numbers', () => {
	test('a setting that is missing or empty gives the fixed number, a real setting wins', () => {
		expect(orFixed(undefined, FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed('', FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed('   ', FIXED_NUMBERS.patient)).toBe('+8801680092067');
		expect(orFixed(' +8801700000000 ', FIXED_NUMBERS.patient)).toBe('+8801700000000');
	});
});
