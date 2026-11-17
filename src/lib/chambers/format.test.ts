import { describe, expect, test } from 'vitest';
import { describeDays, describeHours } from './format';

const BANGLA = /[ঀ-৿]/;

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

describe('describeHours', () => {
	test('opening to closing time, in 12-hour style', () => {
		expect(describeHours({ days: [1], from: '11:00', to: '19:00', slotMinutes: 30 }, 'en')).toMatch(/11:00\s?AM.+7:00\s?PM/);
	});

	test('a lunch break is added when there is one', () => {
		const withBreak = describeHours({ days: [1], from: '11:00', to: '19:00', slotMinutes: 30, breakFrom: '13:00', breakTo: '14:00' }, 'en');
		expect(withBreak).toMatch(/1:00\s?PM/);
		expect(withBreak).toMatch(/2:00\s?PM/);
		expect(describeHours({ days: [1], from: '11:00', to: '19:00', slotMinutes: 30 }, 'en')).not.toContain('(');
	});

	test('Bangla has no English letters', () => {
		const text = describeHours({ days: [1], from: '11:00', to: '19:00', slotMinutes: 30, breakFrom: '13:00', breakTo: '14:00' }, 'bn');
		expect(text).toMatch(BANGLA);
		expect(text).not.toMatch(/[A-Za-z]/);
	});
});
