import { expect, test } from '@playwright/test';

test.describe('Hero doctor image', () => {
	test('the preloaded image is the one the hero actually shows, and it loads', async ({ page }) => {
		await page.goto('/');
		const hero = page.locator('#hero img[fetchpriority="high"]');
		await expect(hero).toBeVisible();

		const heroSrc = await hero.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).pathname);
		const preload = await page.locator('link[rel="preload"][as="image"]').first().getAttribute('href');
		expect(preload, 'preload must target the hero image').toBe(heroSrc);

		await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	});

	test('the portrait is shown without a blend mode on wide and narrow screens', async ({ page }) => {
		for (const width of [1393, 375]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/');
			const blend = await page.locator('#hero img[fetchpriority="high"]').evaluate((img) => getComputedStyle(img).mixBlendMode);
			expect(blend, `at ${width}px`).toBe('normal');
		}
	});
});
