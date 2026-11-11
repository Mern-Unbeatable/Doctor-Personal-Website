import { expect, test } from '@playwright/test';

/**
 * Navbar scroll behaviour:
 * - scrolling down: the bar scrolls away with the page, as it always did;
 * - scrolling up: the bar comes back at the top of the screen;
 * - back at the top of the page: the bar is in its normal place again.
 */
const PAGES = [
	'/', '/about', '/services', '/areas-of-expertise', '/case-study', '/blog', '/faq', '/contact', '/book-appointment', '/privacy', '/terms',
	'/blog/understanding-diabetes-early-signs-and-prevention', '/services/general-medicine-consultation',
	'/bn', '/bn/about', '/bn/services', '/bn/blog', '/bn/faq', '/bn/contact', '/bn/book-appointment', '/bn/privacy', '/bn/terms',
] as const;

async function scrollBy(page: import('@playwright/test').Page, dy: number) {
	// small wheel steps, like a real scroll, so the direction is read correctly
	const steps = Math.ceil(Math.abs(dy) / 100);
	for (let i = 0; i < steps; i++) {
		await page.mouse.wheel(0, Math.sign(dy) * 100);
		await page.waitForTimeout(25);
	}
	await page.waitForTimeout(350);
}

for (const width of [1440, 1024, 768, 425, 375, 320]) {
	test(`${width}px: the navbar goes away when scrolling down and returns when scrolling up`, async ({ page }) => {
		// every page, scrolled with real wheel steps: this takes a while
		test.setTimeout(300_000);
		await page.setViewportSize({ width, height: 800 });
		for (const path of PAGES) {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const bar = page.locator('[data-navbar-bar]');
			const header = page.locator('header[data-placement="overlay"]');
			const home = await bar.boundingBox();
			expect(home, path).not.toBeNull();

			// down: normal behaviour, the bar leaves the screen and is not floating
			await scrollBy(page, 1600);
			await expect(header, path).not.toHaveAttribute('data-floating', '');
			const gone = await bar.boundingBox();
			expect(gone!.y + gone!.height, `${path} at ${width}px: bar should be above the screen`).toBeLessThanOrEqual(0);

			// down more: still gone
			await scrollBy(page, 400);
			await expect(header, path).not.toHaveAttribute('data-floating', '');

			// up: the bar is back at the top of the screen
			await scrollBy(page, -300);
			await expect(header, path).toHaveAttribute('data-floating', '');
			const shown = await bar.boundingBox();
			expect(shown!.y, `${path} at ${width}px`).toBeGreaterThanOrEqual(0);
			expect(shown!.y, `${path} at ${width}px`).toBeLessThan(80);
			expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
			// the bar is really on top: the element at its centre belongs to the bar, not to a section painted over it
			const onTop = await bar.evaluate((el) => {
				const r = el.getBoundingClientRect();
				const hit = document.elementFromPoint(r.left + 20, r.top + r.height / 2);
				return !!hit && el.closest('header')!.contains(hit);
			});
			expect(onTop, `${path} at ${width}px: the bar is hidden behind a section`).toBe(true);

			// down again: it slides away
			await scrollBy(page, 400);
			await expect(header, path).not.toHaveAttribute('data-floating', '');

			// up to the very top: normal place, same as first load
			await scrollBy(page, -3000);
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.waitForTimeout(300);
			await expect(header, path).not.toHaveAttribute('data-floating', '');
			expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe('absolute');
			const back = await bar.boundingBox();
			expect(Math.abs(back!.y - home!.y), path).toBeLessThan(1);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
		}
	});
}

test('the open phone menu stays while the page is scrolled down', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/about');
	await scrollBy(page, 1500);
	await scrollBy(page, -200);
	await expect(page.locator('header[data-placement="overlay"]')).toHaveAttribute('data-floating', '');
	await page.locator('[data-mobile-nav-toggle]').click();
	await expect(page.locator('[data-mobile-nav-panel]')).toHaveAttribute('data-open', '');
	await scrollBy(page, 300);
	await expect(page.locator('header[data-placement="overlay"]')).toHaveAttribute('data-floating', '');
});
