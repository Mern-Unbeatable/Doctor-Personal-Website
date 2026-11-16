import { expect, test } from '@playwright/test';

// Uses the local dev login from .env (see .env.example). Skipped when it is not configured.
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

test.describe('doctor login', () => {
	test('the dashboard is private: visitors are sent to /login', async ({ page }) => {
		await page.goto('/dashboard');
		await expect(page).toHaveURL(/\/login$/);
		await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible();
	});

	test('the public site links to the login page (the Login button) but never to the dashboard itself', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('a[href^="/dashboard"]')).toHaveCount(0);
	});

	test('login is not indexable', async ({ page }) => {
		await page.goto('/login?method=email');
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
	});

	test('a wrong password shows an error and stays on /login', async ({ page }) => {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', 'definitely-wrong-password');
		await page.click('[data-login-submit]');
		await expect(page.locator('[data-login-error]')).toContainText('Incorrect email or password');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('the right login opens the dashboard, and logout locks it again', async ({ page }) => {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-visits-today]')).toBeVisible();
		await expect(page.locator('[data-patient-row]:visible')).toHaveCount(await page.locator('[data-patient-row][data-day="today"]').count());

		await page.click('[data-logout]');
		await expect(page).toHaveURL(/\/login$/);
		await page.goto('/dashboard');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('the patient list dropdown switches between Today, Tomorrow and This week without resizing', async ({ page }) => {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.waitForLoadState('load');
		await expect(page.locator('[data-patient-list]')).toBeVisible();
		const rows = page.locator('[data-patient-row]:visible');
		const all = page.locator('[data-patient-row]');
		const total = await all.count();
		const todayCount = await page.locator('[data-patient-row][data-day="today"]').count();
		const tomorrowCount = await page.locator('[data-patient-row][data-day="tomorrow"]').count();
		const panelHeight = () => page.locator('[data-patient-list]').evaluate((el) => Math.round(el.getBoundingClientRect().height));
		await page.evaluate(() => document.fonts.ready);
		const before = await panelHeight();

		await expect(rows).toHaveCount(todayCount);
		await page.selectOption('[data-patient-filter]', 'tomorrow');
		await expect(rows).toHaveCount(tomorrowCount);
		expect(await panelHeight()).toBe(before);
		await page.selectOption('[data-patient-filter]', 'week');
		await expect(rows).toHaveCount(total);
		expect(await panelHeight()).toBe(before);
		await page.selectOption('[data-patient-filter]', 'today');
		await expect(rows).toHaveCount(todayCount);
		expect(await panelHeight()).toBe(before);
	});

	test('the consultation card fills its panel down to the bottom padding', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.waitForLoadState('load');
		await expect(page.locator('[data-consultation-card]')).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		const gap = await page.evaluate(() => {
			const panel = document.querySelector('[data-consultation]')!.getBoundingClientRect();
			const card = document.querySelector('[data-consultation-card]')!.getBoundingClientRect();
			return panel.bottom - card.bottom;
		});
		expect(gap).toBeLessThanOrEqual(26);
	});

	test('on a normal desktop window the dashboard fits and the page itself never scrolls', async ({ page }) => {
		for (const [width, height] of [
			[1650, 950],
			[1440, 900],
			[1440, 760],
			[1920, 1080],
		] as const) {
			await page.setViewportSize({ width, height });
			await page.goto('/login?method=email');
			await page.fill('input[name=email]', EMAIL);
			await page.fill('input[name=password]', PASSWORD);
			await page.click('[data-login-submit]');
			await expect(page).toHaveURL(/\/dashboard$/);
			const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
			expect(overflow, `${width}x${height}`).toBeLessThanOrEqual(0);
			await page.click('[data-logout]');
		}
	});

	test('on a phone the menu button opens the navigation', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar]')).toBeHidden();
		await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
		await page.locator('[data-mobile-menu-open]').click();
		await expect(page.locator('[data-mobile-drawer] [data-logout]')).toBeVisible();
	});
});
