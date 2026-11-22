import { expect, test, type Page } from '@playwright/test';

/** The payment logos: under the consultation fees on the home page, and in the footer of every page, in English and in Bangla. */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const PATH = ['/', '/bn', '/faq', '/bn/faq'];

const loaded = async (page: Page, selector: string) => {
	const image = page.locator(selector);
	await image.scrollIntoViewIfNeeded();
	await expect(image).toHaveJSProperty('complete', true);
	expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
};

test.describe('payment logos: home page, under the fees', () => {
	test('English: heading, line and the picture, which loads', async ({ page }) => {
		await page.goto('/');
		const box = page.locator('[data-payment-methods]');
		await box.scrollIntoViewIfNeeded();
		await expect(box.locator('[data-payments-heading]')).toHaveText('Payment Methods');
		await expect(box.locator('[data-payments-subtitle]')).toHaveText('Ways to pay for your consultation.');
		await loaded(page, '[data-payment-methods] [data-payment-logos]');
		await expect(box.locator('[data-payment-logos]')).toHaveAttribute('src', '/assets/payments/SSLCommerz-Payment.png');
		await expect(box.locator('[data-payment-logos]')).toHaveAttribute('alt', /Visa.*bKash/);
	});

	test('Bangla: the heading, the line and the picture description are Bangla', async ({ page }) => {
		await page.goto('/bn');
		const box = page.locator('[data-payment-methods]');
		await box.scrollIntoViewIfNeeded();
		await expect(box.locator('[data-payments-heading]')).toHaveText(/[ঀ-৿]/);
		await expect(box.locator('[data-payments-subtitle]')).toHaveText(/[ঀ-৿]/);
		await expect(box.locator('[data-payment-logos]')).toHaveAttribute('alt', /[ঀ-৿]/);
	});

	test('it sits under the fee cards, inside the Consultation Fees section', async ({ page }) => {
		await page.goto('/');
		const fees = page.locator('#fees, [data-package-root]').first();
		await expect(fees.locator('[data-payment-methods]')).toBeVisible();
		const lastCard = await page.locator('[data-fee-card]:visible').last().boundingBox();
		const payments = await page.locator('[data-payment-methods]').boundingBox();
		expect(payments!.y).toBeGreaterThan(lastCard!.y + lastCard!.height);
	});

	test('the old logo files are gone: only the one picture is used', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('[data-payment-method]')).toHaveCount(0);
		for (const old of ['bkash', 'nagad', 'rocket', 'upay', 'stripe']) {
			expect((await page.request.get(`/assets/payments/${old}.svg`)).status(), old).toBe(404);
		}
	});
});

test.describe('payment logos: footer', () => {
	test('"Pay With" and the same picture sit on the right of the copyright line, on every page', async ({ page }) => {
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

	test('the footer and the fees show the very same picture file', async ({ page }) => {
		await page.goto('/');
		const sources = await page.locator('[data-payment-logos]').evaluateAll((images) => images.map((img) => (img as HTMLImageElement).getAttribute('src')));
		expect(sources).toEqual(['/assets/payments/SSLCommerz-Payment.png', '/assets/payments/SSLCommerz-Payment.png']);
	});
});

for (const width of WIDTHS) {
	test(`${width}px: the logos fit without scrolling sideways, in the footer and under the fees, in English and Bangla`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		for (const path of ['/', '/bn']) {
			await page.goto(path);
			await page.locator('[data-payment-methods]').scrollIntoViewIfNeeded();
			await page.locator('[data-footer-bottom]').scrollIntoViewIfNeeded();
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			for (const image of await page.locator('[data-payment-logos]').all()) {
				const box = (await image.boundingBox())!;
				expect(box.x).toBeGreaterThanOrEqual(0);
				expect(box.x + box.width).toBeLessThanOrEqual(width);
				expect(box.width).toBeGreaterThan(200);
			}
		}
	});
}
