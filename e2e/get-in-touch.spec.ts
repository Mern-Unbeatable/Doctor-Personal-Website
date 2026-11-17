import { expect, test } from '@playwright/test';

/** The "Get in touch" banner is a heading only: there is no email or phone field in it, on any page, in either language. */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

for (const path of ['/', '/about', '/bn', '/bn/about']) {
	test.describe(`Get in touch banner on ${path}`, () => {
		for (const width of WIDTHS) {
			test(`at ${width}px: the heading is there, there is no field, and nothing scrolls sideways`, async ({ page }) => {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				const banner = page.locator('section:has(#get-in-touch-heading)');
				await banner.scrollIntoViewIfNeeded();
				await expect(page.locator('#get-in-touch-heading')).toBeVisible();
				await expect(banner.locator('form, input, button, [type="email"], [type="tel"]')).toHaveCount(0);
				expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
			});
		}
	});
}
