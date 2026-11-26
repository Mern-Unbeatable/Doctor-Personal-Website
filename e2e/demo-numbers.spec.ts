import { expect, test, type Page } from '@playwright/test';

/**
 * Easy demonstration numbers, typed without the country code, all with the code 123456: 1111111111 is the doctor,
 * 2222222222 the compounder and 3333333333 the patient. They open the same accounts as the real numbers.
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

test.describe('demonstration numbers', () => {
	test('all 1s opens the doctor dashboard, with the Compounders page', async ({ page }) => {
		await signIn(page, '1111111111');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]', { hasText: 'Compounders' })).toBeVisible();
	});

	test('all 2s opens the compounder dashboard, without the Compounders page', async ({ page }) => {
		await signIn(page, '2222222222');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-person]')).toHaveText('Compounder');
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]', { hasText: 'Compounders' })).toHaveCount(0);
	});

	test('all 3s opens the patient dashboard as the connected patient', async ({ page }) => {
		await signIn(page, '3333333333');
		await expect(page).toHaveURL(/\/patient$/);
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		const saved = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(sessionStorage))));
		expect(saved).toContain('+8801680092067');
	});

	test('the same numbers with a wrong code are refused', async ({ page }) => {
		await page.goto('/login');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('1111111111');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...'000000'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await expect(page).toHaveURL(/\/login/);
	});

	test('any other repeated number is still refused by the phone box', async ({ page }) => {
		await page.goto('/login');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('4444444444');
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-otp-input]')).toHaveCount(0);
	});
});
