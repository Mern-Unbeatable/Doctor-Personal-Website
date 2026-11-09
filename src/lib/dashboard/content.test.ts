import { describe, expect, test } from 'vitest';
import {
	DASHBOARD_NAV,
	DASHBOARD_PATIENTS,
	buildMonth,
	getGreeting,
	percentChange,
} from './content';

describe('getGreeting', () => {
	test('follows the hour of the day', () => {
		expect(getGreeting(6)).toBe('Good Morning');
		expect(getGreeting(12)).toBe('Good Afternoon');
		expect(getGreeting(17)).toBe('Good Evening');
		expect(getGreeting(23)).toBe('Good Evening');
		expect(getGreeting(2)).toBe('Good Evening');
	});
});

describe('percentChange', () => {
	test('rounds and reports direction', () => {
		expect(percentChange(112, 100)).toEqual({ value: 12, direction: 'up' });
		expect(percentChange(80, 100)).toEqual({ value: 20, direction: 'down' });
		expect(percentChange(5, 0)).toEqual({ value: 0, direction: 'up' });
	});
});

describe('buildMonth', () => {
	test('November 2026 starts on Sunday and has 30 days', () => {
		const month = buildMonth(2026, 10, 9);
		expect(month.label).toBe('November 2026');
		expect(month.weeks[0]![0]).toBe(1);
		expect(month.weeks.flat().filter((d) => d !== null)).toHaveLength(30);
		expect(month.today).toBe(9);
		expect(month.weeks.every((week) => week.length === 7)).toBe(true);
	});

	test('pads the first week with empty cells', () => {
		// September 2023 starts on a Friday
		const month = buildMonth(2023, 8);
		expect(month.weeks[0]!.slice(0, 5)).toEqual([null, null, null, null, null]);
		expect(month.weeks[0]![5]).toBe(1);
		expect(month.today).toBeNull();
	});
});

describe('static dashboard content', () => {
	test('only the overview is live; every other module is flagged as coming soon', () => {
		const live = DASHBOARD_NAV.filter((item) => item.href);
		expect(live.map((item) => item.label)).toEqual(['Dashboard']);
		expect(DASHBOARD_NAV.length).toBeGreaterThan(5);
	});

	test('patients have a time, initials and a visit type', () => {
		for (const patient of DASHBOARD_PATIENTS) {
			expect(patient.time).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
			expect(patient.initials).toMatch(/^[A-Z]{2}$/);
			expect(patient.visit.length).toBeGreaterThan(2);
		}
	});
});
