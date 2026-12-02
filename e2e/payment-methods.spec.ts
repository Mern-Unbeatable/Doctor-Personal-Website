import { expect, test, type Page } from '@playwright/test';

/** The payment logos live in the footer of every page only (not on the home page body), in English and in Bangla. */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const PATH = ['/', '/bn', '/faq', '/bn/faq'];

const loaded = async (page: Page, selector: string) => {
	const image = page.locator(selector);
	await image.scrollIntoViewIfNeeded();
	await expect(image).toHaveJSProperty('complete', true);
	expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
};

test.describe('payment logos', () => {
	test('the home page has no Payment Methods section under the fees, and the old logo files are gone', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('[data-payment-methods], [data-payments-heading]')).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Payment Methods' })).toHaveCount(0);
		await expect(page.locator('[data-payment-method]')).toHaveCount(0);
		for (const old of ['bkash', 'nagad', 'rocket', 'upay', 'stripe']) {
			expect((await page.request.get(`/assets/payments/${old}.svg`)).status(), old).toBe(404);
		}
	});

	test('the picture is shown once on a page, in the footer, with a picture description in the page language', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('[data-payment-logos]')).toHaveCount(1);
		await expect(page.locator('[data-footer-payments] [data-payment-logos]')).toHaveAttribute('src', '/assets/payments/SSLCommerz-Payment.png');
		await expect(page.locator('[data-payment-logos]')).toHaveAttribute('alt', /Visa.*bKash/);
		await page.goto('/bn');
		await expect(page.locator('[data-payment-logos]')).toHaveAttribute('alt', /[ঀ-৲৴-৿]/);
	});

	test('"Pay With" and the picture sit on the right of the copyright line, on every page', async ({ page }) => {
		for (const path of PATH) {
			await page.setViewportSize({ width: 1440, height: 900 });
			await page.goto(path);
			const row = page.locator('[data-footer-bottom]');
			await row.scrollIntoViewIfNeeded();
			await expect(row.locator('[data-footer-payments]'), path).toContainText(path.startsWith('/bn') ? 'পেমেন্ট করুন' : 'Pay With');
			await loaded(page, '[data-footer-payments] [data-payment-logos]');
			const copyright = (await row.locator('[data-footer-copyright]').boundingBox())!;
			const logos = (await row.locator('[data-payment-logos]').boundingBox())!;
			expect(logos.x, path).toBeGreaterThan(copyright.x + copyright.width);
			expect(Math.abs(logos.y + logos.height / 2 - (copyright.y + copyright.height / 2)), path).toBeLessThan(logos.height);
		}
	});
});

for (const width of WIDTHS) {
	test(`${width}px: the footer logos fit without scrolling sideways, in English and Bangla`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		for (const path of ['/', '/bn']) {
			await page.goto(path);
			await page.locator('[data-footer-bottom]').scrollIntoViewIfNeeded();
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			const box = (await page.locator('[data-payment-logos]').boundingBox())!;
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(width);
			expect(box.width).toBeGreaterThan(200);
		}
	});
}
