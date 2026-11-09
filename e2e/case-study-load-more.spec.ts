import { expect, test } from '@playwright/test';

const INITIAL = 4;
const TOTAL = 6;

test.describe('Case Study: Show More loads the remaining studies', () => {
	test('starts with four studies, then a click reveals the other two and drops the button', async ({ page }) => {
		await page.goto('/case-study');
		await expect(page.locator('[data-case-item]:visible')).toHaveCount(INITIAL);

		const button = page.locator('[data-case-show-more]');
		await expect(button).toBeVisible();
		await button.click();

		await expect(page.locator('[data-case-item]:visible')).toHaveCount(TOTAL);
		await expect(button).toBeHidden();
	});

	test('the first newly shown study receives keyboard focus', async ({ page }) => {
		await page.goto('/case-study');
		await page.locator('[data-case-show-more]').click();
		const firstNew = page.locator('[data-case-item]').nth(INITIAL).locator('a[data-case-card]');
		await expect(firstNew).toBeFocused();
	});

	test('the two added studies open real detail pages', async ({ page }) => {
		await page.goto('/case-study');
		await page.locator('[data-case-show-more]').click();
		for (const [slug, heading] of [
			['controlling-high-blood-pressure-long-term', /Controlling High Blood Pressure/i],
			['restoring-energy-with-thyroid-care', /Restoring Energy/i],
		] as const) {
			const response = await page.goto(`/case-study/${slug}`);
			expect(response?.ok()).toBeTruthy();
			await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
		}
	});

	test.describe('without JavaScript', () => {
		test.use({ javaScriptEnabled: false });
		test('all six studies are visible and there is no dead button', async ({ page }) => {
			await page.goto('/case-study');
			await expect(page.locator('[data-case-item]:visible')).toHaveCount(TOTAL);
			await expect(page.locator('[data-case-show-more]')).toBeHidden();
		});
	});
});
