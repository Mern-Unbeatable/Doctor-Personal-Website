import { describe, expect, test } from 'vitest';
import { describeDays, describeOpening } from './format';

const BANGLA = /[ঀ-৲৴-৿]/;

describe('describeDays', () => {
	test('a run of three or more days is written as a range', () => {
		expect(describeDays([1, 2, 3, 4, 5], 'en')).toBe('Mon to Fri');
		expect(describeDays([0, 1, 2, 3], 'en')).toBe('Sun to Wed');
	});

	test('one or two days are listed', () => {
		expect(describeDays([6], 'en')).toBe('Sat');
		expect(describeDays([0, 6], 'en')).toBe('Sun, Sat');
		expect(describeDays([1, 2], 'en')).toBe('Mon, Tue');
	});

	test('separate groups are joined with commas, in week order whatever the order given', () => {
		expect(describeDays([6, 1, 2, 3], 'en')).toBe('Mon to Wed, Sat');
		expect(describeDays([5, 1, 3], 'en')).toBe('Mon, Wed, Fri');
	});

	test('the same days in Bangla use Bangla day names', () => {
		expect(describeDays([1, 2, 3, 4, 5], 'bn')).toMatch(BANGLA);
		expect(describeDays([1, 2, 3, 4, 5], 'bn')).not.toMatch(/[A-Za-z]/);
	});

	test('no days gives an empty text', () => {
		expect(describeDays([], 'en')).toBe('');
	});
});

describe('describeOpening', () => {
	const hours = { days: [1], from: '11:00', to: '19:00', slotMinutes: 30 };

	test('opening to closing time, in 12-hour style', () => {
		expect(describeOpening(hours, 'en')).toMatch(/11:00[\s ]?AM.+7:00[\s ]?PM/);
	});

	test('Bangla has no English letters', () => {
		const text = describeOpening(hours, 'bn');
		expect(text).toMatch(BANGLA);
		expect(text).not.toMatch(/[A-Za-z]/);
	});
});
