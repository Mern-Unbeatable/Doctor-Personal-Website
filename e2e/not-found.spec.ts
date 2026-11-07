import { expect, test } from '@playwright/test';

test.describe('404 page', () => {
	test('unknown route shows not-found content and home CTA', async ({ page }) => {
		const response = await page.goto('/this-page-does-not-exist');
		expect(response?.status()).toBe(404);

		await expect(page.getByRole('heading', { name: /Oops! Page not found/i })).toBeVisible();
		await page.getByRole('link', { name: /Back To Home/i }).click();
		await expect(page).toHaveURL('/');
	});
});
