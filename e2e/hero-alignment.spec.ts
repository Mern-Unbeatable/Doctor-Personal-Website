import { expect, test } from '@playwright/test';

const WIDTHS = [768, 1020, 1428, 1920];
/** The title's first glyph has a little built-in side bearing. */
const EDGE_TOLERANCE_PX = 8;
/** Old top gap was 16px (20px from tablet width); the Figma-style gap is double. */
const MIN_TOP_GAP_PX = 32;

for (const width of WIDTHS) {
	test(`hero title lines up with the navbar edges at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);

		const m = await page.evaluate(() => {
			const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
			const span = document.querySelector('#hero-heading span') as HTMLElement;
			const range = document.createRange();
			range.selectNodeContents(span);
			const text = range.getBoundingClientRect();
			const credentials = document.querySelector('#hero-heading')!.parentElement!.querySelector('p')!.getBoundingClientRect();
			return { barLeft: bar.left, barRight: bar.right, textLeft: text.left, textRight: text.right, credRight: credentials.right };
		});

		expect(Math.abs(m.textLeft - m.barLeft), 'title left edge vs navbar left edge').toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
		expect(m.textRight, 'title must not pass the navbar right edge').toBeLessThanOrEqual(m.barRight + 1);
		expect(m.barRight - m.textRight, 'title should reach the navbar right edge').toBeLessThanOrEqual(EDGE_TOLERANCE_PX * 3);
		expect(Math.abs(m.credRight - m.barRight), 'credentials right edge vs navbar right edge').toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
	});
}

test('navbar has a doubled gap above it on the hero and on inner pages', async ({ page }) => {
	await page.setViewportSize({ width: 1428, height: 800 });
	for (const path of ['/', '/about']) {
		await page.goto(path);
		const top = await page.evaluate(() => document.querySelector('[data-navbar-bar]')!.getBoundingClientRect().top);
		expect(top, `${path} navbar top gap`).toBeGreaterThanOrEqual(MIN_TOP_GAP_PX);
	}
});

/** Space that must remain between the navbar's bottom edge and the title's top edge. */
const MIN_TITLE_CLEARANCE_PX = 8;

for (const [width, height] of [[1428, 800], [768, 900], [375, 800], [320, 700]] as const) {
	test(`hero title does not collide with the navbar at ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		const { barBottom, titleTop } = await page.evaluate(() => {
			const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
			const span = document.querySelector('#hero-heading span') as HTMLElement;
			const range = document.createRange();
			range.selectNodeContents(span);
			return { barBottom: bar.bottom, titleTop: range.getBoundingClientRect().top };
		});
		expect(titleTop - barBottom).toBeGreaterThanOrEqual(MIN_TITLE_CLEARANCE_PX);
	});
}
