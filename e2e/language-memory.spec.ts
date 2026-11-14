import { expect, test } from '@playwright/test';

/** The language a visitor chose is remembered: the next visit to an English address opens the Bangla page. */
test.describe('remembering the language', () => {
	test('nothing is remembered until the language switch is used', async ({ page }) => {
		await page.goto('/about');
		await expect(page).toHaveURL(/\/about$/);
		await page.goto('/');
		await expect(page).toHaveURL(/localhost:4321\/$/);
	});

	test('after choosing Bangla, English addresses open in Bangla, on any page', async ({ page }) => {
		await page.goto('/');
		await page.locator('[data-lang-switch] a[data-lang="bn"]:visible').first().click();
		await expect(page).toHaveURL(/\/bn$/);

		await page.goto('/');
		await expect(page).toHaveURL(/\/bn$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await page.goto('/about');
		await expect(page).toHaveURL(/\/bn\/about$/);
	});

	test('choosing English again is remembered too, and the dashboard and the API are never moved', async ({ page, request }) => {
		await page.goto('/bn');
		await page.locator('[data-lang-switch] a[data-lang="bn"], [data-lang-switch] a[data-lang="en"]').first().click();
		await expect(page).toHaveURL(/localhost:4321\/$/);
		await page.goto('/about');
		await expect(page).toHaveURL(/\/about$/);

		await page.context().addCookies([{ name: 'site-lang', value: 'bn', url: 'http://localhost:4321' }]);
		const login = await page.request.get('/login', { maxRedirects: 0 });
		expect(login.status()).toBe(200);
		expect((await request.get('/healthz', { maxRedirects: 0 })).status()).toBe(200);
	});
});
