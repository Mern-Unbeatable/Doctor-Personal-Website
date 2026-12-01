import { expect, test, type Page } from '@playwright/test';

/**
 * Signed in, the website's bar shows Dashboard instead of Login, for all three dashboards: the doctor and a compounder
 * go to /dashboard, the patient to /patient. Each dashboard has a way back to the website. Uses the demonstration
 * numbers (1111111111 doctor, 2222222222 compounder, 3333333333 patient) and the code 123456.
 */
const DEMO_OTP = '123456';

async function signIn(page: Page, number: string) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
}

const desktopLogin = (page: Page) => page.locator('[data-login-trigger]').first();
const desktopDashboard = (page: Page) => page.locator('[data-dashboard-link="desktop"]');

test.describe('the website bar for a signed-in visitor', () => {
	test('nobody signed in: Login shows, Dashboard does not', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/');
		await expect(desktopLogin(page)).toBeVisible();
		await expect(desktopDashboard(page)).toBeHidden();
	});

	for (const [who, number] of [
		['the doctor', '1111111111'],
		['a compounder', '2222222222'],
	] as const) {
		test(`${who}: Dashboard instead of Login, and back and forth between the website and the dashboard`, async ({ page }) => {
			await page.setViewportSize({ width: 1440, height: 900 });
			await signIn(page, number);
			await expect(page).toHaveURL(/\/dashboard$/);

			// The dashboard links back to the website ...
			await page.locator('[data-dashboard-home]:visible').first().click();
			await expect(page).toHaveURL(/localhost:\d+\/$/);
			// ... where the bar offers Dashboard in place of Login.
			await expect(desktopDashboard(page)).toBeVisible();
			await expect(desktopLogin(page)).toBeHidden();
			await expect(desktopDashboard(page)).toHaveAttribute('href', '/dashboard');
			await desktopDashboard(page).click();
			await expect(page).toHaveURL(/\/dashboard$/);

			// After signing out, Login is back.
			await page.locator('[data-logout]:visible').first().click();
			await page.goto('/');
			await expect(desktopLogin(page)).toBeVisible();
			await expect(desktopDashboard(page)).toBeHidden();
		});
	}

	test('the patient: Dashboard opens the patient dashboard, in the page language too', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, '3333333333');
		await expect(page).toHaveURL(/\/patient$/);
		await page.locator('[data-portal-home]').click();
		await expect(desktopDashboard(page)).toBeVisible();
		await expect(desktopLogin(page)).toBeHidden();
		await desktopDashboard(page).click();
		await expect(page).toHaveURL(/\/patient$/);

		await page.goto('/bn');
		await expect(desktopDashboard(page)).toContainText('ড্যাশবোর্ড');
		await expect(desktopDashboard(page)).toHaveAttribute('href', '/bn/patient');
	});

	test('on a phone the menu shows Dashboard in place of Login', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page, '1111111111');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.goto('/');
		await page.locator('[data-mobile-nav-toggle], [aria-label="Open menu"]').first().click();
		const mobile = page.locator('[data-dashboard-link="mobile"]');
		await expect(mobile).toBeVisible();
		await expect(page.locator('[data-mobile-nav-panel] [data-login-trigger]')).toBeHidden();
		await mobile.click();
		await expect(page).toHaveURL(/\/dashboard$/);
	});
});
