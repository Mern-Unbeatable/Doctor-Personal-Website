import { expect, test } from '@playwright/test';

/** The payment methods under the consultation fees on the home page, in English and in Bangla. */
const IDS = ['bkash', 'nagad', 'rocket', 'upay', 'stripe'];
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

test.describe('payment methods', () => {
	test('English: five methods in two groups, each with a picture that loads and its name', async ({ page }) => {
		await page.goto('/');
		const box = page.locator('[data-payment-methods]');
		await box.scrollIntoViewIfNeeded();
		await expect(box.locator('[data-payments-heading]')).toHaveText('Payment Methods');
		await expect(box.locator('[data-payment-method]')).toHaveCount(5);
		for (const id of IDS) {
			const cell = box.locator(`[data-payment-method="${id}"]`);
			await expect(cell).toBeVisible();
			await expect(cell.locator('img')).toHaveJSProperty('complete', true);
			expect(await cell.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth), id).toBeGreaterThan(0);
		}
		await expect(box.locator('[data-payment-group="mobile"] [data-payment-method]')).toHaveCount(4);
		await expect(box.locator('[data-payment-group="card"] [data-payment-method]')).toHaveCount(1);
		await expect(box.locator('[data-payment-method="bkash"] [data-payment-name]')).toHaveText('bKash');
	});

	test('Bangla: the headings and the names are Bangla', async ({ page }) => {
		await page.goto('/bn');
		const box = page.locator('[data-payment-methods]');
		await box.scrollIntoViewIfNeeded();
		await expect(box.locator('[data-payments-heading]')).toHaveText(/[ঀ-৿]/);
		await expect(box.locator('[data-payments-subtitle]')).toHaveText(/[ঀ-৿]/);
		for (const id of IDS) await expect(box.locator(`[data-payment-method="${id}"] [data-payment-name]`), id).toHaveText(/[ঀ-৿]/);
		await expect(box.locator('[data-payment-method="bkash"] img')).toHaveAttribute('alt', 'বিকাশ');
		await expect(box.locator('[data-payment-method="stripe"] img')).toHaveAttribute('alt', 'স্ট্রাইপ');
	});

	test('it sits under the fee cards, inside the Consultation Fees section', async ({ page }) => {
		await page.goto('/');
		const fees = page.locator('#fees, [data-package-root]').first();
		await expect(fees.locator('[data-payment-methods]')).toBeVisible();
		const lastCard = await page.locator('[data-fee-card]:visible').last().boundingBox();
		const payments = await page.locator('[data-payment-methods]').boundingBox();
		expect(payments!.y).toBeGreaterThan(lastCard!.y + lastCard!.height);
	});

	for (const width of WIDTHS) {
		test(`${width}px: it fits without scrolling sideways, in English and Bangla`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			for (const path of ['/', '/bn']) {
				await page.goto(path);
				await page.locator('[data-payment-methods]').scrollIntoViewIfNeeded();
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
				for (const cell of await page.locator('[data-payment-method]').all()) {
					const box = (await cell.boundingBox())!;
					expect(box.x).toBeGreaterThanOrEqual(0);
					expect(box.x + box.width).toBeLessThanOrEqual(width);
				}
			}
		});
	}
});
