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

/**
 * The content is pulled up over the bottom of the title band. Nothing opaque may sit there at the page
 * edges, otherwise the band's fade is cut off by a hard horizontal step.
 */
const EDGE_INSET_PX = 12;
const INTO_BAND_PX = 10;

for (const path of PAGES) {
	test(`${path}: the title band fades out cleanly at the page edges (no opaque section on top)`, async ({ page }) => {
		await page.setViewportSize({ width: 1910, height: 900 });
		await page.goto(path);
		await page.evaluate(() => document.fonts.ready);
		const covering = await page.evaluate(
			({ inset, into }) => {
				const band = document.querySelector('main .bg-mist')!;
				const rect = band.getBoundingClientRect();
				const stack = document.elementsFromPoint(inset, rect.bottom - into);
				// Everything above the band at that point, top-most first.
				const above = stack.slice(0, stack.indexOf(band) < 0 ? stack.length : stack.indexOf(band));
				return above
					.filter((el) => !['rgba(0, 0, 0, 0)', 'transparent'].includes(getComputedStyle(el).backgroundColor))
					.filter((el) => el !== document.body && el !== document.documentElement)
					.map((el) => el.tagName + '#' + el.id);
			},
			{ inset: EDGE_INSET_PX, into: INTO_BAND_PX },
		);
		expect(covering, 'opaque elements painted over the band fade').toEqual([]);
	});
}

/** The appointment times must be fully visible on phones, not hidden behind a sideways scroll. */
for (const width of [375, 320]) {
	test(`book-appointment: the whole schedule fits without sideways scrolling at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/book-appointment');
		await page.evaluate(() => document.fonts.ready);
		const fits = await page.evaluate(() => {
			const scroller = document.querySelector('[data-schedule-panel] .overflow-x-auto')!;
			const timing = [...document.querySelectorAll('[data-schedule-cell]')].filter((_, i) => i % 3 === 2).map((el) => el.getBoundingClientRect());
			const box = scroller.getBoundingClientRect();
			return { noOverflow: scroller.scrollWidth <= scroller.clientWidth + 1, timingInside: timing.every((r) => r.right <= box.right + 1) };
		});
		expect(fits.noOverflow).toBe(true);
		expect(fits.timingInside).toBe(true);
	});
}
