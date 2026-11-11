import { expect, test, type Page } from '@playwright/test';

/**
 * The Bangla hero title fills the line like the English one (same left edge, same right edge, same height), at every breakpoint:
 * Laptop L 1440, Laptop 1024, Tablet 768, Mobile L 425, M 375 and S 320 (and a wide desktop).
 */
const WIDTHS = [1920, 1440, 1024, 768, 425, 375, 320] as const;

async function hero(page: Page, path: string, width: number) {
	await page.setViewportSize({ width, height: width > 700 ? 860 : 800 });
	await page.goto(path);
	await page.evaluate(() => document.fonts.ready);
	return page.evaluate(() => {
		const span = document.querySelector('#hero-heading span')!;
		const range = document.createRange();
		range.selectNodeContents(span);
		const text = range.getBoundingClientRect();
		const credentials = [...document.querySelectorAll('#hero p')].find((p) => /MBBS/.test(p.textContent ?? ''))!.getBoundingClientRect();
		return {
			fontSize: getComputedStyle(span).fontSize,
			left: Math.round(text.left),
			centerY: Math.round(text.top + text.height / 2),
			textWidth: Math.round(text.width),
			boxWidth: Math.round(span.getBoundingClientRect().width),
			credentialsTop: Math.round(credentials.top),
			sideways: document.documentElement.scrollWidth > innerWidth,
		};
	});
}

for (const width of WIDTHS) {
	test(`${width}px: the Bangla hero title fills the line like the English one, in the same place`, async ({ page }) => {
		const en = await hero(page, '/', width);
		const bn = await hero(page, '/bn', width);
		// Nearly the same size (Bangla is a touch smaller so that it ends at the same edge).
		expect(Math.abs(parseFloat(bn.fontSize) / parseFloat(en.fontSize) - 1), 'size within 8% of English').toBeLessThanOrEqual(0.08);
		expect(Math.abs(bn.textWidth - en.textWidth) / en.textWidth, 'the line is filled as far as the English one').toBeLessThanOrEqual(0.04);
		expect(bn.left, 'same left edge').toBe(en.left);
		expect(Math.abs(bn.centerY - en.centerY), 'same height on the page').toBeLessThanOrEqual(2);
		expect(bn.credentialsTop, 'the degrees line stays where it is').toBe(en.credentialsTop);
		expect(bn.textWidth, 'the title fits its line').toBeLessThanOrEqual(bn.boxWidth);
		expect(bn.sideways).toBe(false);
		expect(en.sideways).toBe(false);
	});
}
