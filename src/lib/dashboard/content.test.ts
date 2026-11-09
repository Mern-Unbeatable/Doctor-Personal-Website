import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
	DASHBOARD_DOCTOR,
	DASHBOARD_NAV,
	DASHBOARD_DAY_FILTERS,
	DASHBOARD_PATIENTS,
	patientsForFilter,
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

describe('doctor images', () => {
	test('the dashboard card and the login page both use the dr-dashboard WebP', () => {
		expect(DASHBOARD_DOCTOR.heroImage.src).toBe('/assets/dr-dashboard.webp');
		expect(existsSync(`public${DASHBOARD_DOCTOR.heroImage.src}`)).toBe(true);
		expect(DASHBOARD_DOCTOR.loginImage.src).toBe('/assets/dr-dashboard.webp');
	});
});

describe('static dashboard content', () => {
	test('every sidebar item is a real page under /dashboard, with unique paths', () => {
		expect(DASHBOARD_NAV.map((item) => item.label)).toEqual([
			'Dashboard',
			'Appointments',
			'Patients',
			'Services & Fees',
			'Website Content',
			'Patient Reviews',
			'Messages',
			'Settings',
		]);
		const hrefs = DASHBOARD_NAV.map((item) => item.href);
		expect(hrefs.every((href) => href?.startsWith('/dashboard'))).toBe(true);
		expect(new Set(hrefs).size).toBe(DASHBOARD_NAV.length);
	});

	test('the patient list dropdown offers Today, Tomorrow and This week', () => {
		expect(DASHBOARD_DAY_FILTERS.map((f) => f.label)).toEqual(['Today', 'Tomorrow', 'This week']);
	});

	test('Today lists five patients, Tomorrow only its own, and This week lists everyone', () => {
		expect(patientsForFilter('today')).toHaveLength(5);
		const tomorrow = patientsForFilter('tomorrow');
		expect(tomorrow.length).toBeGreaterThan(0);
		expect(tomorrow.every((p) => p.day === 'tomorrow')).toBe(true);
		expect(patientsForFilter('week')).toHaveLength(DASHBOARD_PATIENTS.length);
	});

	test('patients have a time, initials and a visit type', () => {
		for (const patient of DASHBOARD_PATIENTS) {
			expect(patient.time).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
			expect(patient.initials).toMatch(/^[A-Z]{2}$/);
			expect(patient.visit.length).toBeGreaterThan(2);
		}
	});
});
