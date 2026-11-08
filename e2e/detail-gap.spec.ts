import { expect, test } from '@playwright/test';

const PAGES = [
	'/about',
	'/blog/understanding-diabetes-early-signs-and-prevention',
	'/services/general-medicine-consultation',
	'/areas-of-expertise/hypertension-management',
	'/case-study/comprehensive-diabetes-management',
] as const;

/**
 * Acceptable distance from the title's bottom edge to the top of the main photo. The photo always starts at
 * the same place as on About (see page-start.spec.ts), so a longer title simply uses up more of this gap:
 * it only has to clear the photo and must not leave a large empty strip.
 */
const GAP_RANGE_WIDE_PX = { min: 24, max: 180 };
const GAP_RANGE_PHONE_PX = { min: 16, max: 110 };

for (const path of PAGES) {
	for (const [width, range] of [[1910, GAP_RANGE_WIDE_PX], [375, GAP_RANGE_PHONE_PX]] as const) {
		test(`${path} keeps the title close to the photo at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);

			const gap = await page.evaluate(() => {
				const title = document.querySelector('main h1')!.getBoundingClientRect();
				const photo = document.querySelector('main figure img')!.getBoundingClientRect();
				return photo.top - title.bottom;
			});
			expect(gap, 'photo must not sit too far from the title').toBeLessThanOrEqual(range.max);
			expect(gap, 'photo must keep some breathing room below the title').toBeGreaterThanOrEqual(range.min);
		});
	}
}

/** How far the striped background must run down behind the top of the photo (Figma). */
const MIN_BG_OVERLAP_WIDE_PX = 40;
const MIN_BG_OVERLAP_PHONE_PX = 24;

for (const path of PAGES) {
	for (const [width, minOverlap] of [[1910, MIN_BG_OVERLAP_WIDE_PX], [375, MIN_BG_OVERLAP_PHONE_PX]] as const) {
		test(`${path} lets the striped background run behind the photo at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);

			const { overlap, photoOnTop } = await page.evaluate(() => {
				const band = document.querySelector('main .bg-mist')!.getBoundingClientRect();
				const img = document.querySelector('main figure img') as HTMLElement;
				const photo = img.getBoundingClientRect();
				const probe = document.elementFromPoint(photo.left + photo.width / 2, photo.top + 6);
				return { overlap: band.bottom - photo.top, photoOnTop: probe === img };
			});
			expect(overlap, 'background bottom minus photo top').toBeGreaterThanOrEqual(minOverlap);
			expect(photoOnTop, 'photo must paint above the background').toBe(true);
		});
	}
}
