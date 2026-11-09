import { expect, test } from '@playwright/test';

const INITIAL = 4;
const TOTAL = 6;

test.describe('Blog: Show More loads the remaining posts', () => {
	test('starts with four posts, then a click reveals the other two and drops the button', async ({ page }) => {
		await page.goto('/blog');
		await expect(page.locator('[data-blog-item]:visible')).toHaveCount(INITIAL);

		const button = page.locator('[data-blog-show-more]');
		await expect(button).toBeVisible();
		await button.click();

		await expect(page.locator('[data-blog-item]:visible')).toHaveCount(TOTAL);
		await expect(button).toBeHidden();
	});

	test('the first newly shown post receives keyboard focus', async ({ page }) => {
		await page.goto('/blog');
		await page.locator('[data-blog-show-more]').click();
		await expect(page.locator('[data-blog-item]').nth(INITIAL).locator('a[data-blog-card]')).toBeFocused();
	});

	test('the two added posts open real detail pages', async ({ page }) => {
		await page.goto('/blog');
		await page.locator('[data-blog-show-more]').click();
		for (const [slug, heading] of [
			['living-well-with-high-cholesterol-diet-activity-and-medicines', /High Cholesterol/i],
			['thyroid-health-spotting-problems-early', /Thyroid Health/i],
		] as const) {
			const response = await page.goto(`/blog/${slug}`);
			expect(response?.ok()).toBeTruthy();
			await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
		}
	});

	test.describe('without JavaScript', () => {
		test.use({ javaScriptEnabled: false });
		test('all six posts are visible and there is no dead button', async ({ page }) => {
			await page.goto('/blog');
			await expect(page.locator('[data-blog-item]:visible')).toHaveCount(TOTAL);
			await expect(page.locator('[data-blog-show-more]')).toBeHidden();
		});
	});
});
