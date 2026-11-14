import { expect, test, type Page } from '@playwright/test';

/** The patient and compounder sidebars use the same sizes, text and spacing as the doctor dashboard sidebar. */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const DEMO_OTP = '123456';
const HEIGHTS = [800, 960, 1080];

const measure = (page: Page, sidebar: string, item: string, logout: string) =>
	page.evaluate(
		({ sidebar, item, logout }) => {
			const root = document.querySelector(sidebar) as HTMLElement;
			const items = [...root.querySelectorAll<HTMLElement>(item)];
			const style = (el: HTMLElement) => getComputedStyle(el);
			const boxes = items.map((el) => el.getBoundingClientRect());
			const out = document.querySelector(logout) as HTMLElement;
			const avatar = root.querySelector('img, [data-portal-avatar]') as HTMLElement;
			return {
				width: Math.round(root.getBoundingClientRect().width),
				itemHeight: Math.round(boxes[0]!.height * 10) / 10,
				itemStep: Math.round((boxes[1]!.top - boxes[0]!.top) * 10) / 10,
				itemWidth: Math.round(boxes[0]!.width),
				fontSize: style(items[0]!).fontSize,
				fontWeightActive: style(items.find((el) => el.getAttribute('aria-current') === 'page') ?? items[0]!).fontWeight,
				radius: style(items[0]!).borderTopLeftRadius,
				paddingLeft: style(items[0]!).paddingLeft,
				gap: style(items[0]!).columnGap,
				logoutHeight: Math.round(out.getBoundingClientRect().height),
				logoutFont: style(out).fontSize,
				logoutRadius: style(out).borderTopLeftRadius,
				avatarSize: Math.round(avatar.getBoundingClientRect().width),
				sidePadding: Math.round(items[0]!.getBoundingClientRect().left - root.getBoundingClientRect().left),
			};
		},
		{ sidebar, item, logout },
	);

for (const height of HEIGHTS) {
	test(`at ${height}px tall the patient sidebar matches the doctor sidebar: item size, text, spacing, buttons and avatar`, async ({ page }) => {
		await page.setViewportSize({ width: 1440, height });
		await page.goto('/login');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/dashboard/appointments');
		const admin = await measure(page, '[data-dashboard-sidebar]', '[data-dashboard-nav-item]', '[data-dashboard-sidebar] [data-logout]');

		await page.context().clearCookies();
		await page.goto('/sign-in/patient');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01712345678');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await page.locator('[data-login-continue]').click();
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		const patient = await measure(page, '[data-portal-sidebar]', '[data-portal-nav]', '[data-portal-sidebar] [data-mock-sign-out]');

		expect(patient.width).toBe(admin.width);
		expect(patient.fontSize).toBe(admin.fontSize);
		expect(patient.fontWeightActive).toBe(admin.fontWeightActive);
		expect(patient.radius).toBe(admin.radius);
		expect(patient.paddingLeft).toBe(admin.paddingLeft);
		expect(patient.gap).toBe(admin.gap);
		expect(patient.itemWidth).toBe(admin.itemWidth);
		expect(patient.sidePadding).toBe(admin.sidePadding);
		expect(patient.itemHeight).toBeCloseTo(admin.itemHeight, 0);
		expect(patient.itemStep).toBeCloseTo(admin.itemStep, 0);
		expect(patient.logoutHeight).toBe(admin.logoutHeight);
		expect(patient.logoutFont).toBe(admin.logoutFont);
		expect(patient.logoutRadius).toBe(admin.logoutRadius);
		expect(patient.avatarSize).toBe(admin.avatarSize);
	});
}

for (const height of HEIGHTS) {
	test(`at ${height}px tall the compounder sidebar matches the doctor sidebar too, with the same Clinic and Website headings`, async ({ page }) => {
		await page.setViewportSize({ width: 1440, height });
		await page.goto('/login');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/dashboard/appointments');
		const admin = await measure(page, '[data-dashboard-sidebar]', '[data-dashboard-nav-item]', '[data-dashboard-sidebar] [data-logout]');
		const adminHeading = await page.locator('[data-dashboard-nav] > div > p').first().evaluate((el) => {
			const s = getComputedStyle(el);
			return { size: s.fontSize, transform: s.textTransform, spacing: s.letterSpacing, color: s.color };
		});

		await page.context().clearCookies();
		await page.goto('/sign-in/staff');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01711000001');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await page.locator('[data-login-continue]').click();
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		const staff = await measure(page, '[data-portal-sidebar]', '[data-staff-nav]', '[data-portal-sidebar] [data-mock-sign-out]');
		await expect(page.locator('[data-portal-group]')).toHaveText(['Clinic', 'Website']);
		const staffHeading = await page.locator('[data-portal-group]').first().evaluate((el) => {
			const s = getComputedStyle(el);
			return { size: s.fontSize, transform: s.textTransform, spacing: s.letterSpacing, color: s.color };
		});

		expect(staffHeading).toEqual(adminHeading);
		expect(staff.width).toBe(admin.width);
		expect(staff.fontSize).toBe(admin.fontSize);
		expect(staff.radius).toBe(admin.radius);
		expect(staff.paddingLeft).toBe(admin.paddingLeft);
		expect(staff.gap).toBe(admin.gap);
		expect(staff.itemWidth).toBe(admin.itemWidth);
		expect(staff.sidePadding).toBe(admin.sidePadding);
		expect(staff.itemHeight).toBeCloseTo(admin.itemHeight, 0);
		expect(staff.logoutHeight).toBe(admin.logoutHeight);
		expect(staff.avatarSize).toBe(admin.avatarSize);
	});
}
