import { expect, test } from '@playwright/test';

test.describe('Back to top button', () => {
	test('is hidden at the top of the page and no longer covers the hero stats', async ({ page }) => {
		await page.setViewportSize({ width: 1393, height: 760 });
		await page.goto('/');
		const button = page.getByRole('link', { name: 'Back to top' });
		await expect(button).toHaveCSS('opacity', '0');
		await expect(page.getByText('Years of Experience')).toBeVisible();
	});

	test('appears after scrolling down and returns to the top when clicked', async ({ page }) => {
		await page.setViewportSize({ width: 1393, height: 760 });
		await page.goto('/');
		await page.mouse.wheel(0, 1600);
		const button = page.getByRole('link', { name: 'Back to top' });
		await expect(button).toHaveCSS('opacity', '1');

		await button.click();
		await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(50);
		await expect(button).toHaveCSS('opacity', '0');
	});
});
