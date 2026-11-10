import { expect, test, type Page } from '@playwright/test';

type Rect = { x: number; y: number; width: number; height: number };
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function cardParts(page: Page) {
	return page.evaluate(() => {
		const rect = (el: Element): Rect => {
			const r = el.getBoundingClientRect();
			return { x: r.x, y: r.y, width: r.width, height: r.height };
		};
		return [...document.querySelectorAll('#contact-cards li article, section[aria-label="Contact details"] li article')].map((card) => {
			const image = card.querySelector('img')!;
			// text rectangles: use the real glyph boxes so empty space beside short lines does not count
			const texts = [...card.querySelectorAll('p, a')].map((el) => {
				const range = document.createRange();
				range.selectNodeContents(el);
				const r = range.getBoundingClientRect();
				return { x: r.x, y: r.y, width: r.width, height: r.height, text: el.textContent!.trim() };
			});
			return { card: rect(card), image: rect(image), texts, position: getComputedStyle(image).position };
		});
	});
}

/** Contact Me page: the stethoscope drawing is decoration, so it must never sit on top of the card's text. */
for (const width of [320, 375, 425, 768, 1020, 1024, 1100, 1180, 1279]) {
	test(`contact cards at ${width}px: the stethoscope never covers the text, and stays inside its card`, async ({ page }) => {
		await page.setViewportSize({ width, height: 858 });
		await page.goto('/contact');
		await page.evaluate(() => document.fonts.ready);
		const cards = await cardParts(page);
		expect(cards.length).toBe(3);
		for (const [index, card] of cards.entries()) {
			expect(card.image.x, `card ${index} image left`).toBeGreaterThanOrEqual(card.card.x - 1);
			expect(card.image.x + card.image.width, `card ${index} image right`).toBeLessThanOrEqual(card.card.x + card.card.width + 1);
			expect(card.image.y, `card ${index} image top`).toBeGreaterThanOrEqual(card.card.y - 1);
			expect(card.image.y + card.image.height, `card ${index} image bottom`).toBeLessThanOrEqual(card.card.y + card.card.height + 1);
			for (const text of card.texts) expect(overlap(card.image, text), `card ${index}: "${text.text}" is covered`).toBe(false);
		}
		// All three cards are the same height, so the row stays tidy.
		expect(new Set(cards.map((c) => Math.round(c.card.height))).size).toBe(1);
	});
}

test('contact cards at 1280px and wider keep the approved look: the drawing is a corner watermark', async ({ page }) => {
	for (const width of [1280, 1440]) {
		await page.setViewportSize({ width, height: 858 });
		await page.goto('/contact');
		const cards = await cardParts(page);
		for (const card of cards) {
			expect(card.position).toBe('absolute');
			expect(Math.round(card.card.x + card.card.width - (card.image.x + card.image.width)), `${width}px right edge`).toBeLessThanOrEqual(8);
		}
	}
});
