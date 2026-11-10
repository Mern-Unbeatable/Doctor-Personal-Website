import { expect, test } from '@playwright/test';

/** Widths from tablet up, where the title is a single line sized to the container. */
const SINGLE_LINE_WIDTHS = [768, 900, 1020, 1100, 1378, 1428, 1920];

for (const width of SINGLE_LINE_WIDTHS) {
	test(`hero title fits inside its container at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);

		const { textLeft, textRight, boxLeft, boxRight } = await page.evaluate(() => {
			const span = document.querySelector('#hero-heading span') as HTMLElement;
			const range = document.createRange();
			range.selectNodeContents(span);
			const text = range.getBoundingClientRect();
			const box = span.getBoundingClientRect();
			return { textLeft: text.left, textRight: text.right, boxLeft: box.left, boxRight: box.right };
		});

		expect(textRight, 'last letter must not run past the container').toBeLessThanOrEqual(boxRight + 1);
		expect(textLeft).toBeGreaterThanOrEqual(boxLeft - 1);
	});
}

test('hero title stays on one line from tablet width up, and on phones too (same as the desktop name)', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => document.fonts.ready);
	const lineCount = async (width: number) => {
		await page.setViewportSize({ width, height: 800 });
		return page.evaluate(() => {
			const span = document.querySelector('#hero-heading span') as HTMLElement;
			const range = document.createRange();
			range.selectNodeContents(span);
			return range.getClientRects().length;
		});
	};
	expect(await lineCount(1428)).toBe(1);
	for (const w of [425, 375, 320]) expect(await lineCount(w), `${w}px`).toBe(1);
});
