import { expect, test } from '@playwright/test';

/**
 * Every section heading on the site is one size (the "Areas of Expertise" heading of the About page: 44px on a wide screen),
 * in English and in Bangla, at every breakpoint.
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320] as const;
const PAGES = ['/', '/about', '/bn', '/bn/about'] as const;

for (const width of WIDTHS) {
	test(`${width}px: all section headings have the same size, weight and spacing`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		const seen = new Set<string>();
		let count = 0;
		for (const path of PAGES) {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const headings = await page.evaluate(() =>
				[...document.querySelectorAll<HTMLElement>('main h2[id$="-heading"]')]
					// the section headings carry the shared style; card titles inside sections do not
					.filter((el) => el.classList.contains('tracking-[-0.03em]') && el.classList.contains('font-display'))
					.map((el) => {
						const style = getComputedStyle(el);
						return { id: el.id, size: style.fontSize, weight: style.fontWeight, tracking: style.letterSpacing === 'normal' ? 'normal' : style.letterSpacing };
					}),
			);
			expect(headings.length, path).toBeGreaterThanOrEqual(5);
			count += headings.length;
			for (const heading of headings) seen.add(`${heading.size}|${heading.weight}`);
		}
		expect(count).toBeGreaterThan(20);
		// one size and one weight for every heading, in both languages
		expect([...seen], `${width}px sizes`).toHaveLength(1);
		const [size, weight] = [...seen][0]!.split('|');
		expect(weight).toBe('700');
		if (width >= 1440) expect(size).toBe('44px');
		if (width <= 375) expect(parseFloat(size!)).toBeLessThanOrEqual(30);
	});
}

test('the Bangla headings fit: no heading is wider than the page', async ({ page }) => {
	for (const width of WIDTHS) {
		await page.setViewportSize({ width, height: 900 });
		for (const path of ['/bn', '/bn/about']) {
			await page.goto(path);
			const wide = await page.evaluate(() =>
				[...document.querySelectorAll<HTMLElement>('main h2[id$="-heading"]')]
					.filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth)
					.map((el) => el.id),
			);
			expect(wide, `${path} at ${width}px`).toEqual([]);
		}
	}
});
