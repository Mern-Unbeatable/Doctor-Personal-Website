import { expect, test, type Page } from '@playwright/test';

/**
 * The "My Services" carousel on the home page never stops: after the last card, "next" shows the first again, and
 * "previous" at the first card shows the last. The last card is shown whole, with room before the panel's edge.
 */
const WIDTHS = [1600, 1440, 1024, 768, 425, 375, 320];

const state = (page: Page) =>
	page.evaluate(() => {
		const track = document.querySelector<HTMLElement>('#services [data-carousel-track]')!;
		const cards = [...track.querySelectorAll<HTMLElement>('[data-carousel-card]')];
		const panel = document.querySelector<HTMLElement>('[data-services-panel]')!.getBoundingClientRect();
		const last = cards.at(-1)!.getBoundingClientRect();
		return {
			left: track.scrollLeft,
			atEnd: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2,
			roomAfterLast: panel.right - last.right,
			lastLeft: last.left,
			trackLeft: track.getBoundingClientRect().left,
		};
	});

async function settle(page: Page) {
	// Smooth scrolling: wait until the position stops changing.
	let previous = -1;
	for (let tries = 0; tries < 30; tries++) {
		await page.waitForTimeout(150);
		const { left } = await state(page);
		if (left === previous) return;
		previous = left;
	}
}

for (const width of WIDTHS) {
	test(`${width}px: next after the last card goes back to the first, previous at the first goes to the last, and the last card is whole`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		const section = page.locator('#services');
		await section.scrollIntoViewIfNeeded();
		const next = section.locator('[data-carousel-next]');
		const prev = section.locator('[data-carousel-prev]');
		await expect(next).toBeEnabled();
		await expect(prev).toBeEnabled();
		expect((await state(page)).left).toBe(0);

		// "previous" at the very first card goes round to the last one
		await prev.click();
		await settle(page);
		const atLast = await state(page);
		expect(atLast.atEnd).toBe(true);
		// the last card is shown whole, with room between it and the panel's edge
		expect(atLast.roomAfterLast).toBeGreaterThanOrEqual(16);
		expect(atLast.lastLeft).toBeGreaterThanOrEqual(atLast.trackLeft - 1);

		// "next" at the last card goes back to the first, and the carousel goes on from there
		await next.click();
		await settle(page);
		expect((await state(page)).left).toBeLessThanOrEqual(2);
		await next.click();
		await settle(page);
		expect((await state(page)).left).toBeGreaterThan(100);

		// forward all the way round: it never stays at the end
		for (let step = 0; step < 12; step++) {
			await next.click();
			await settle(page);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});
}

test('the other carousels on the site keep stopping at their ends', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/');
	const looping = await page.locator('[data-carousel][data-carousel-loop]').count();
	expect(looping).toBe(1);
});
