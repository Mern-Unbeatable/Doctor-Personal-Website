import { expect, test } from '@playwright/test';

test.describe('404 page', () => {
	test('unknown route shows not-found content and home CTA', async ({ page }) => {
		const response = await page.goto('/this-page-does-not-exist');
		expect(response?.status()).toBe(404);

		await expect(page.getByRole('heading', { name: /Oops! Page not found/i })).toBeVisible();
		await page.getByRole('link', { name: /Back To Home/i }).click();
		await expect(page).toHaveURL('/');
	});
});

/** Figma: the 404 digits span about half the page, and the card spans almost the whole content width. */
const MIN_DIGITS_SHARE = 0.4;
const MIN_CARD_SHARE_OF_CONTAINER = 0.9;
const MAX_CARD_RADIUS_PX = 30;

async function measure404(page: import('@playwright/test').Page) {
	await page.evaluate(() => document.fonts.ready);
	return page.evaluate(() => {
		const digitsEl = document.querySelector('[data-not-found-code]')!;
		const range = document.createRange();
		range.selectNodeContents(digitsEl);
		const digits = range.getBoundingClientRect();
		const card = document.querySelector('[data-not-found-card]')!;
		const cardBox = card.getBoundingClientRect();
		const container = card.closest('[data-not-found-container]')!.getBoundingClientRect();
		return {
			viewport: window.innerWidth,
			digitsWidth: digits.width,
			digitsBottom: digits.bottom,
			digitsFill: getComputedStyle(digitsEl).backgroundImage,
			cardWidth: cardBox.width,
			cardTop: cardBox.top,
			cardHeight: cardBox.height,
			containerWidth: container.width,
			radius: parseFloat(getComputedStyle(card).borderTopLeftRadius),
			overflowX: document.documentElement.scrollWidth > window.innerWidth,
		};
	});
}

test.describe('404 page matches the Figma', () => {
	test('the 404 digits are large and coloured like the hero title', async ({ page }) => {
		await page.setViewportSize({ width: 1400, height: 900 });
		await page.goto('/no-such-page');
		const m = await measure404(page);
		expect(m.digitsWidth / m.viewport).toBeGreaterThanOrEqual(MIN_DIGITS_SHARE);
		// Slate that fades out, not translucent grey.
		expect(m.digitsFill).toContain('rgb(95, 115, 123)');
	});

	test('the card spans the content width with small corners', async ({ page }) => {
		await page.setViewportSize({ width: 1400, height: 900 });
		await page.goto('/no-such-page');
		const m = await measure404(page);
		expect(m.cardWidth / m.containerWidth).toBeGreaterThanOrEqual(MIN_CARD_SHARE_OF_CONTAINER);
		expect(m.radius).toBeLessThanOrEqual(MAX_CARD_RADIUS_PX);
	});

	test('the card overlaps the bottom of the digits and sits just below the vertical middle', async ({ page }) => {
		await page.setViewportSize({ width: 1400, height: 900 });
		await page.goto('/no-such-page');
		const m = await measure404(page);
		expect(m.cardTop).toBeLessThan(m.digitsBottom);
		expect(m.cardTop / 900).toBeGreaterThan(0.42);
		expect(m.cardTop / 900).toBeLessThan(0.62);
	});

	test('the body text wraps onto two lines inside the card, as in the Figma', async ({ page }) => {
		await page.setViewportSize({ width: 1400, height: 900 });
		await page.goto('/no-such-page');
		await page.evaluate(() => document.fonts.ready);
		const lines = await page.evaluate(() => {
			const p = document.querySelector('[data-not-found-card] p')!;
			const range = document.createRange();
			range.selectNodeContents(p);
			return new Set([...range.getClientRects()].map((r) => Math.round(r.top / 4))).size;
		});
		expect(lines).toBe(2);
	});

	for (const width of [768, 375, 320]) {
		test(`nothing overflows sideways and the link stays reachable at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 700 });
			await page.goto('/no-such-page');
			const m = await measure404(page);
			expect(m.overflowX).toBe(false);
			await expect(page.getByRole('link', { name: /Back To Home/i })).toBeVisible();
		});
	}
});
