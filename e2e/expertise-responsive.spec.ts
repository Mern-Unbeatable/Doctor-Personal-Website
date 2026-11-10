import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [320, 375, 425, 768, 1020, 1024, 1100, 1180, 1279] as const;

async function open(page: Page, path: string, width: number) {
	await page.setViewportSize({ width, height: 858 });
	await page.goto(path);
	await page.evaluate(() => document.fonts.ready);
	await page.addStyleTag({ content: 'main section, main article { content-visibility: visible !important; }' });
}

/** Label bars under the photos: tidy text, equal height across a row, badge inside, nothing clipped. */
for (const [name, path] of [
	['Areas of Expertise page', '/areas-of-expertise'],
	['home page Areas of Expertise', '/'],
] as const) {
	for (const width of WIDTHS) {
		test(`${name} at ${width}px: label bars are tidy and equal in height`, async ({ page }) => {
			await open(page, path, width);
			const titleSize = await page.locator('[data-expertise-label] span').first().evaluate((el) => getComputedStyle(el).fontSize);
			if (width < 768) expect(titleSize, 'calmer title on phones').toBe('20px');
			const bars = await page.locator('[data-expertise-label]').evaluateAll((labels) =>
				labels.map((label) => {
					const title = label.querySelector('span')!;
					const style = getComputedStyle(title);
					const bar = label.getBoundingClientRect();
					const badge = label.querySelector('[data-arrow-badge]')!.getBoundingClientRect();
					const box = title.getBoundingClientRect();
					const card = label.closest('li')!.getBoundingClientRect();
					return {
						text: title.textContent!.trim(),
						lines: Math.round(box.height / Number.parseFloat(style.lineHeight)),
						clipped: title.scrollWidth > title.clientWidth + 1,
						textClear: box.right <= badge.left,
						badgeInside: badge.right <= bar.right && badge.left >= bar.left,
						height: Math.round(bar.height),
						rowTop: Math.round(card.top),
						bottom: Math.round(bar.bottom),
						cardBottom: Math.round(card.bottom),
					};
				}),
			);
			expect(bars.length).toBeGreaterThanOrEqual(3);
			for (const bar of bars) {
				expect(bar.lines, `${bar.text} lines`).toBeLessThanOrEqual(2);
				expect(bar.clipped, `${bar.text} clipped`).toBe(false);
				expect(bar.textClear, `${bar.text} clear of the badge`).toBe(true);
				expect(bar.badgeInside, `${bar.text} badge inside the bar`).toBe(true);
			}
			// Bars that share a row are the same height and end on the same line.
			const rows = new Map<number, typeof bars>();
			for (const bar of bars) rows.set(bar.rowTop, [...(rows.get(bar.rowTop) ?? []), bar]);
			for (const row of rows.values()) {
				expect(new Set(row.map((b) => b.height)).size, `bars in a row: ${row.map((b) => b.height).join(', ')}`).toBe(1);
				expect(new Set(row.map((b) => b.bottom)).size, 'bars end on one line').toBe(1);
			}
		});
	}
}

test('Areas of Expertise label bars keep the approved 22px title and 52px badge from 1280px', async ({ page }) => {
	for (const width of [1280, 1440]) {
		await open(page, '/areas-of-expertise', width);
		expect(await page.locator('[data-expertise-label] span').first().evaluate((el) => getComputedStyle(el).fontSize), `${width}px title`).toBe('22px');
		const badge = (await page.locator('[data-expertise-label] [data-arrow-badge]').first().boundingBox())!;
		expect(Math.round(badge.width), `${width}px badge`).toBe(52);
	}
});

/** "Get in touch with me for Appointment": the heading must fit inside its card on every phone. */
for (const path of ['/', '/areas-of-expertise/hypertension-management', '/services/general-medicine-consultation']) {
	for (const width of [320, 375, 425, 600, 768]) {
		test(`${path} at ${width}px: the Get in touch heading fits inside its card`, async ({ page }) => {
			await open(page, path, width);
			const banner = page.locator('section[aria-labelledby="get-in-touch-heading"], section:has(#get-in-touch-heading)').first();
			await banner.scrollIntoViewIfNeeded();
			const result = await page.evaluate(() => {
				const heading = document.querySelector('#get-in-touch-heading')!;
				const card = heading.closest('.overflow-hidden')!.getBoundingClientRect();
				const cardStyle = getComputedStyle(heading.closest('.overflow-hidden')!);
				const padRight = Number.parseFloat(cardStyle.paddingRight);
				const lines = [...heading.querySelectorAll('span')].map((span) => {
					const range = document.createRange();
					range.selectNodeContents(span);
					const r = range.getBoundingClientRect();
					return { text: span.textContent!.trim(), right: r.right, left: r.left };
				});
				return { cardRight: card.right, cardLeft: card.left, padRight, lines };
			});
			for (const line of result.lines) {
				expect(line.right, `"${line.text}" stays inside the card`).toBeLessThanOrEqual(result.cardRight - result.padRight + 1);
				expect(line.left, `"${line.text}" starts inside the card`).toBeGreaterThanOrEqual(result.cardLeft);
			}
		});
	}
}
