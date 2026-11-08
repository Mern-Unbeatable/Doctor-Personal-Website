import { expect, test, type Page } from '@playwright/test';

/** Every inner page that has the mist title band. About is the reference design. */
const PAGES = [
	'/about',
	'/blog',
	'/blog/understanding-diabetes-early-signs-and-prevention',
	'/services',
	'/services/general-medicine-consultation',
	'/areas-of-expertise',
	'/areas-of-expertise/hypertension-management',
	'/case-study',
	'/case-study/comprehensive-diabetes-management',
	'/contact',
	'/faq',
	'/book-appointment',
	'/terms',
	'/privacy',
] as const;

/** clamp(1.5rem, 3.5vw, 3rem): how far the content is pulled up behind the band's faded bottom. */
const REM_PX = 16;
const expectedOverlap = (viewportWidth: number) =>
	Math.min(Math.max(1.5 * REM_PX, viewportWidth * 0.035), 3 * REM_PX);

const VIEWPORTS = [1910, 1391, 768, 375] as const;
const ROUNDING_PX = 1.5;

async function measure(page: Page) {
	await page.evaluate(() => document.fonts.ready);
	return page.evaluate(() => {
		const band = document.querySelector('main .bg-mist')!;
		const bandRect = band.getBoundingClientRect();
		const content = band.nextElementSibling!.getBoundingClientRect();
		const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
		const firstInBand = band.querySelector('h1')!.parentElement!.firstElementChild!.getBoundingClientRect();
		return {
			overlap: bandRect.bottom - content.top,
			titleBlockTop: firstInBand.top - bar.bottom,
			bandHeightSansTitle: bandRect.height,
		};
	});
}

for (const path of PAGES) {
	for (const width of VIEWPORTS) {
		test(`${path} starts its content in the same place as About at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			const m = await measure(page);
			expect(Math.abs(m.overlap - expectedOverlap(width))).toBeLessThanOrEqual(ROUNDING_PX);
		});
	}
}

test('the title sits the same distance below the navbar on every page', async ({ page }) => {
	await page.setViewportSize({ width: 1391, height: 900 });
	const offsets: Record<string, number> = {};
	for (const path of PAGES) {
		await page.goto(path);
		offsets[path] = (await measure(page)).titleBlockTop;
	}
	const reference = offsets['/about']!;
	for (const [path, offset] of Object.entries(offsets)) {
		expect(Math.abs(offset - reference), `${path} title offset`).toBeLessThanOrEqual(ROUNDING_PX);
	}
});

/** Detail pages (long, wrapping titles and a "Back to..." link) must not push the photo lower than About does. */
const DETAIL_PAGES = [
	'/blog/understanding-diabetes-early-signs-and-prevention',
	'/blog/managing-high-blood-pressure-long-term-heart-health',
	'/services/general-medicine-consultation',
	'/services/chronic-disease-management',
	'/areas-of-expertise/hypertension-management',
	'/areas-of-expertise/heart-thyroid-care',
	'/case-study/comprehensive-diabetes-management',
	'/case-study/managing-multiple-chronic-conditions',
] as const;

const photoTop = (page: Page) =>
	page.evaluate(async () => {
		await document.fonts.ready;
		return document.querySelector('main figure img')!.getBoundingClientRect().top;
	});

for (const width of VIEWPORTS) {
	test(`detail pages start their photo exactly where About does at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/about');
		const reference = await photoTop(page);
		for (const path of DETAIL_PAGES) {
			await page.goto(path);
			expect(Math.abs((await photoTop(page)) - reference), path).toBeLessThanOrEqual(ROUNDING_PX);
		}
	});
}
