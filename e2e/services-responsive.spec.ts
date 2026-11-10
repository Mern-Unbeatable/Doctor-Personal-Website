import { expect, test } from '@playwright/test';

/** My Services page on small laptops: the title beside the arrow badge must not squeeze into three lines. */
for (const width of [1020, 1024, 1100, 1180]) {
	test(`${width}px: every service title fits in at most two lines beside its arrow badge`, async ({ page }) => {
		await page.setViewportSize({ width, height: 858 });
		await page.goto('/services');
		await page.addStyleTag({ content: 'main section { content-visibility: visible !important; }' });
		const rows = await page.locator('[data-service-title]').evaluateAll((titles) =>
			titles.map((title) => {
				const style = getComputedStyle(title);
				const lines = Math.round(title.getBoundingClientRect().height / Number.parseFloat(style.lineHeight));
				const bar = title.closest('[data-service-label]')!.getBoundingClientRect();
				const badge = title.parentElement!.querySelector('[data-arrow-badge]')!.getBoundingClientRect();
				const box = title.getBoundingClientRect();
				return { text: title.textContent!.trim(), lines, clipped: title.scrollWidth > title.clientWidth + 1, titleRight: box.right, badgeLeft: badge.left, barRight: bar.right, badgeRight: badge.right };
			}),
		);
		expect(rows.length).toBe(6);
		for (const row of rows) {
			expect(row.lines, `${row.text} wraps to ${row.lines} lines`).toBeLessThanOrEqual(2);
			expect(row.clipped, row.text).toBe(false);
			expect(row.titleRight, `${row.text}: text clear of the badge`).toBeLessThanOrEqual(row.badgeLeft);
			expect(row.badgeRight, `${row.text}: badge inside the bar`).toBeLessThanOrEqual(row.barRight);
		}
		// Bars in one row stay equally tall.
		const heights = await page.locator('[data-service-label]').evaluateAll((bars) => bars.map((bar) => Math.round(bar.getBoundingClientRect().height)));
		for (let row = 0; row < heights.length; row += 3) expect(new Set(heights.slice(row, row + 3)).size, `row ${row / 3 + 1} bars equal height`).toBe(1);
	});
}

test('1280px and wider keep the approved larger title and badge', async ({ page }) => {
	for (const width of [1280, 1440]) {
		await page.setViewportSize({ width, height: 858 });
		await page.goto('/services');
		await page.addStyleTag({ content: 'main section { content-visibility: visible !important; }' });
		const size = await page.locator('[data-service-title]').first().evaluate((el) => getComputedStyle(el).fontSize);
		expect(size, `${width}px title`).toBe('22px');
		const badge = (await page.locator('[data-arrow-badge]').first().boundingBox())!;
		expect(Math.round(badge.width), `${width}px badge`).toBe(56);
	}
});
