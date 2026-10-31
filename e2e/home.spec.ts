import { expect, test } from '@playwright/test';

test.describe('Home page', () => {
	test('shows navbar, placeholder section, and footer', async ({ page }) => {
		await page.goto('/');

		await expect(page).toHaveTitle(/Doctor Personal Website/);
		await expect(page.getByRole('banner')).toBeVisible();
		await expect(page.getByRole('heading', { name: /Your content goes here/i })).toBeVisible();
		await expect(page.getByRole('contentinfo')).toBeVisible();
	});
});
