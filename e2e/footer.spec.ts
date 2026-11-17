import { expect, test } from '@playwright/test';

/** A name set in 32px type with 1.375 line height is about 44px tall on one line. */
const SINGLE_LINE_MAX_HEIGHT_PX = 56;
/** Four 54px social buttons in a single row are about 54px tall. */
const SINGLE_ROW_MAX_HEIGHT_PX = 70;

for (const width of [1020, 1100, 1405]) {
	test(`footer profile stays compact at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		const footer = page.getByRole('contentinfo');
		await footer.scrollIntoViewIfNeeded();

		const name = await footer.locator('[data-footer-name]').boundingBox();
		expect(name!.height, 'name must not wrap').toBeLessThan(SINGLE_LINE_MAX_HEIGHT_PX);

		const socials = await footer.getByRole('list').filter({ has: page.getByLabel('LinkedIn') }).boundingBox();
		expect(socials!.height, 'socials must stay on one row').toBeLessThan(SINGLE_ROW_MAX_HEIGHT_PX);
	});
}

test('footer link columns all fit inside the light panel at 1020px', async ({ page }) => {
	await page.setViewportSize({ width: 1020, height: 800 });
	await page.goto('/');
	const footer = page.getByRole('contentinfo');
	await footer.scrollIntoViewIfNeeded();

	const panel = await footer.locator('[data-footer-panel]').boundingBox();
	const legal = await footer.getByRole('link', { name: 'Terms & Conditions' }).boundingBox();
	expect(legal!.x + legal!.width).toBeLessThanOrEqual(panel!.x + panel!.width);
});

/** The connect strip of the footer is a heading only: there is no email field in it, in either language, at any width. */
for (const path of ['/', '/about', '/bn', '/bn/about']) {
	for (const width of [1440, 1024, 768, 425, 375, 320]) {
		test(`footer connect strip on ${path} at ${width}px: heading only, no email field, nothing scrolls sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			const footer = page.getByRole('contentinfo');
			await footer.scrollIntoViewIfNeeded();
			await expect(footer.locator('#footer-heading, h2').first()).toBeVisible();
			await expect(footer.locator('[data-footer-email], input[type="email"], #footer-email')).toHaveCount(0);
			await expect(page.getByPlaceholder(/Enter Your Email|আপনার ইমেইল লিখুন/)).toHaveCount(0);
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
		});
	}
}
