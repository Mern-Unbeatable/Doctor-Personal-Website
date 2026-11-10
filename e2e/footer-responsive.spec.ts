import { expect, test, type Page } from '@playwright/test';

const PHONES = [425, 375, 320] as const;

async function socials(page: Page, width: number) {
	await page.setViewportSize({ width, height: 858 });
	await page.goto('/');
	const footer = page.locator('footer');
	await footer.scrollIntoViewIfNeeded();
	const links = footer.locator('a[aria-label]:has([data-social-glyph])');
	await expect(links).toHaveCount(4);
	const boxes = await links.evaluateAll((els) =>
		els.map((el) => {
			const r = el.getBoundingClientRect();
			const g = el.querySelector('[data-social-glyph]')!.getBoundingClientRect();
			return { x: r.x, y: r.y, w: r.width, h: r.height, glyph: g.width };
		}),
	);
	const card = (await footer.locator('a[aria-label]:has([data-social-glyph])').first().evaluate((el) => {
		const ul = el.closest('ul')!;
		const parent = ul.parentElement!.getBoundingClientRect();
		return { left: parent.left, right: parent.right };
	}));
	return { boxes, card };
}

for (const width of PHONES) {
	test(`footer social icons are compact on a ${width}px phone, in one tidy row`, async ({ page }) => {
		const { boxes, card } = await socials(page, width);
		for (const box of boxes) {
			expect(box.w, 'button width').toBeGreaterThanOrEqual(38);
			expect(box.w, 'button width').toBeLessThanOrEqual(44);
			expect(box.h, 'button height').toBeGreaterThanOrEqual(38);
			expect(box.h, 'button height').toBeLessThanOrEqual(44);
			expect(box.glyph, 'icon size').toBeGreaterThanOrEqual(18);
			expect(box.glyph, 'icon size').toBeLessThanOrEqual(22);
		}
		expect(new Set(boxes.map((b) => Math.round(b.y))).size, 'one row').toBe(1);
		const last = boxes.at(-1)!;
		expect(last.x + last.w, 'inside the card').toBeLessThanOrEqual(card.right + 1);
		expect(boxes[0]!.x, 'inside the card').toBeGreaterThanOrEqual(card.left - 1);
		// even gaps between the buttons
		const gaps = boxes.slice(1).map((b, i) => Math.round(b.x - (boxes[i]!.x + boxes[i]!.w)));
		expect(new Set(gaps).size, 'even spacing').toBe(1);
	});
}

test('tablet and wider keep the approved larger icon buttons', async ({ page }) => {
	for (const [width, size] of [
		[768, 52],
		[1020, 54],
		[1440, 54],
	] as const) {
		const { boxes } = await socials(page, width);
		for (const box of boxes) expect(Math.round(box.w), `${width}px`).toBe(size);
	}
});
