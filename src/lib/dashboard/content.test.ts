import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
	DASHBOARD_DOCTOR,
	DASHBOARD_NAV,
	DASHBOARD_DAY_FILTERS,
	buildMonth,
	clinicToday,
	getGreeting,
} from './content';

describe('clinicToday', () => {
	test('uses the clinic day in Bangladesh, even when UTC is still the day before', () => {
		expect(clinicToday(new Date('2026-12-25T20:30:00Z'))).toBe('2026-12-26');
		expect(clinicToday(new Date('2026-12-26T04:00:00Z'))).toBe('2026-12-26');
	});
});

describe('getGreeting', () => {
	test('follows the hour of the day', () => {
		expect(getGreeting(6)).toBe('Good Morning');
		expect(getGreeting(12)).toBe('Good Afternoon');
		expect(getGreeting(17)).toBe('Good Evening');
		expect(getGreeting(23)).toBe('Good Evening');
		expect(getGreeting(2)).toBe('Good Evening');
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
	test('the sidebar groups every page under Clinic, Website or Account, each with a unique path', () => {
		expect(DASHBOARD_NAV.map((item) => item.label)).toEqual([
			'Dashboard',
			'Appointments',
			'Patients',
			'Patient Care',
			'Collections',
			'Messages',
			'Notifications',
			'Finance',
			'Compounders',
			'About Page',
			'Blog',
			'Health Videos',
			'Case Studies',
			'Services',
			'Expertise',
			'Fees',
			'Chambers',
			'Reviews',
			'FAQ',
			'Settings',
		]);
		const hrefs = DASHBOARD_NAV.map((item) => item.href);
		expect(hrefs.every((href) => href.startsWith('/dashboard'))).toBe(true);
		expect(new Set(hrefs).size).toBe(DASHBOARD_NAV.length);
		expect([...new Set(DASHBOARD_NAV.map((item) => item.group))]).toEqual(['Clinic', 'Website', 'Account']);
	});

	test('the patient list dropdown offers Today, Tomorrow and This week', () => {
		expect(DASHBOARD_DAY_FILTERS.map((f) => f.label)).toEqual(['Today', 'Tomorrow', 'This week']);
	});


});
