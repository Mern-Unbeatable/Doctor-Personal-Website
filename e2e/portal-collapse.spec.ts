import { expect, test, type Page } from '@playwright/test';

/** The patient sidebar collapses to icons, like the sidebar of the doctor dashboard. */
const DEMO_OTP = '123456';

async function signIn(page: Page, role: 'patient', number: string) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page.locator(`[data-mock-dashboard="${role}"]`)).toBeVisible();
}

test.describe('collapsing the sidebar', () => {
	test('a button collapses the sidebar to icons, it is remembered after a reload, and it expands again', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		const sidebar = page.locator('[data-portal-sidebar]');
		const toggle = page.locator('[data-portal-sidebar-toggle]');
		await expect(toggle).toBeVisible();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(Math.round((await sidebar.boundingBox())!.width)).toBe(288);

		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.poll(async () => Math.round((await sidebar.boundingBox())!.width)).toBe(76);
		// every menu item is still there as an icon with its name as a tooltip, and the words are hidden
		const items = page.locator('[data-portal-nav]');
		await expect(items).toHaveCount(5);
		await expect(items.first().locator('svg')).toBeVisible();
		await expect(items.first()).toHaveAttribute('title', /.+/);
		await expect(items.first().locator('[data-portal-label]')).toBeHidden();
		await items.nth(1).click();
		await expect(page.locator('[data-portal-section="documents"]')).toBeVisible();

		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		expect(Math.round((await sidebar.boundingBox())!.width)).toBe(76);

		await page.locator('[data-portal-sidebar-toggle]').click();
		await expect.poll(async () => Math.round((await sidebar.boundingBox())!.width)).toBe(288);
		await expect(items.first().locator('[data-portal-label]')).toBeVisible();
	});

	test('the main area uses the room that is freed, and nothing sideways appears', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		const before = (await page.locator('[data-portal-main]').boundingBox())!.width;
		await page.locator('[data-portal-sidebar-toggle]').click();
		await expect.poll(async () => (await page.locator('[data-portal-main]').boundingBox())!.width).toBeGreaterThan(before + 150);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});

	test('the menu icons stay in view and the sidebar never scrolls sideways, even when toggled quickly', async ({ page }) => {
		await page.setViewportSize({ width: 1853, height: 579 });
		await signIn(page, 'patient', '01680092067');
		const toggle = page.locator('[data-portal-sidebar-toggle]');
		for (let click = 0; click < 4; click += 1) {
			await toggle.click();
			await page.waitForTimeout(60);
		}
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(async () => Math.round((await page.locator('[data-portal-sidebar]').boundingBox())!.width)).toBe(288);
		const sidebar = await page.locator('[data-portal-sidebar]').evaluate((el) => ({ left: el.scrollLeft, over: el.scrollWidth - el.clientWidth }));
		expect(sidebar).toEqual({ left: 0, over: 0 });
		for (const item of await page.locator('[data-portal-nav]').all()) {
			const icon = (await item.locator('svg').boundingBox())!;
			expect(icon.x, 'the icon starts inside the sidebar').toBeGreaterThanOrEqual(8);
		}
	});

	test('sign out stays reachable when the sidebar is collapsed', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		await page.locator('[data-portal-sidebar-toggle]').click();
		await expect(page.locator('[data-mock-sign-out]')).toBeVisible();
		await page.locator('[data-mock-sign-out]').click();
		await expect(page).toHaveURL(/\/login$/);
	});

	test('on a phone there is no collapse button, because the menu is a strip of tabs', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page, 'patient', '01680092067');
		await expect(page.locator('[data-portal-sidebar-toggle]')).toBeHidden();
	});
});
