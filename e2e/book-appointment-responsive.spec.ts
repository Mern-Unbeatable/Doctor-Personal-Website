import { expect, test, type Page } from '@playwright/test';

const PHOTO_ASPECT = 1600 / 1195; // contact.webp

async function open(page: Page, width: number, height = 858) {
	await page.setViewportSize({ width, height });
	await page.goto('/book-appointment');
	await page.evaluate(() => document.fonts.ready);
	await page.addStyleTag({ content: 'main section, main article { content-visibility: visible !important; }' });
}

const panelParts = (page: Page) =>
	page.evaluate(() => {
		const image = document.querySelector('main article figure img') as HTMLImageElement;
		const figure = image.parentElement!.getBoundingClientRect();
		const form = document.querySelector('main article form')!.closest('div.flex')!.getBoundingClientRect();
		const img = image.getBoundingClientRect();
		return { figure: { x: figure.x, y: figure.y, w: figure.width, h: figure.height, r: figure.right, b: figure.bottom }, form: { x: form.x, y: form.y, w: form.width, h: form.height }, img: { w: img.width, h: img.height } };
	});

test.describe('photo beside the form', () => {
	for (const width of [1020, 1024, 1100, 1180, 1279]) {
		test(`${width}px: the photo sits above the form at full width and shows both people`, async ({ page }) => {
			await open(page, width);
			const { figure, form, img } = await panelParts(page);
			expect(figure.b, 'photo above the form').toBeLessThanOrEqual(form.y);
			expect(Math.abs(figure.w - form.w), 'same width as the form').toBeLessThanOrEqual(2);
			// A photo cropped only top/bottom (never left/right) keeps the patient AND the doctor in view.
			expect(img.w / img.h, 'wide enough to keep the whole width of the photo').toBeGreaterThanOrEqual(PHOTO_ASPECT - 0.02);
			expect(img.h, 'not a giant photo').toBeLessThan(720);
			const position = await page.locator('main article figure img').evaluate((el) => getComputedStyle(el).objectPosition);
			expect(position.split(' ')[1], 'the faces stay in view').toMatch(/^(0%|[0-9]{1,2}(\.\d+)?%|0px)$/);
		});
	}

	for (const width of [1280, 1440]) {
		test(`${width}px: desktop keeps the approved side-by-side layout`, async ({ page }) => {
			await open(page, width);
			const { figure, form } = await panelParts(page);
			expect(figure.r, 'photo left of the form').toBeLessThanOrEqual(form.x);
			expect(Math.abs(figure.y - form.y), 'same top').toBeLessThanOrEqual(1);
			expect(Math.abs(figure.h - form.h), 'same height').toBeLessThanOrEqual(2);
		});
	}

	test('tablet stacks the photo above the form too', async ({ page }) => {
		await open(page, 768);
		const { figure, form } = await panelParts(page);
		expect(figure.b).toBeLessThanOrEqual(form.y);
	});
});

const rowsInfo = (page: Page) =>
	page.evaluate(() => {
		const panel = document.querySelector('[data-schedule-panel]')!.getBoundingClientRect();
		const head = document.querySelector('[data-schedule-panel] thead')!.getBoundingClientRect();
		const lines = (el: Element) => {
			const range = document.createRange();
			range.selectNodeContents(el);
			return range.getClientRects().length;
		};
		const rows = [...document.querySelectorAll('[data-schedule-panel] tbody tr')].map((row) => {
			const [week, place, timing] = [...row.querySelectorAll('[data-schedule-cell]')];
			const r = row.getBoundingClientRect();
			const rect = (el: Element) => {
				const range = document.createRange();
				range.selectNodeContents(el);
				return range.getBoundingClientRect();
			};
			return {
				display: getComputedStyle(row).display,
				rowLeft: r.left, rowRight: r.right,
				weekLines: lines(week!), timingLines: lines(timing!),
				weekY: rect(week!).y, placeY: rect(place!).y, timingY: rect(timing!).y,
				weekX: rect(week!).x, timingX: rect(timing!).x, placeX: rect(place!).x,
				timingRight: rect(timing!).right,
			};
		});
		return { panelLeft: panel.left, panelRight: panel.right, headWidth: head.width, headVisibleHeader: getComputedStyle(document.querySelector('[data-schedule-panel] thead')!).position, rows, sideways: document.documentElement.scrollWidth > innerWidth };
	});

test.describe('Timing for Appointments', () => {
	for (const width of [425, 375, 320]) {
		test(`${width}px: each day is a tidy card with the day and time on one line and the place underneath`, async ({ page }) => {
			await open(page, width);
			const info = await rowsInfo(page);
			expect(info.headWidth, 'column headings are for screen readers only on a phone').toBeLessThanOrEqual(1);
			expect(info.rows.length).toBeGreaterThan(0);
			for (const row of info.rows) {
				expect(row.display).toBe('grid');
				expect(row.weekLines, 'day on one line').toBe(1);
				expect(row.timingLines, 'time on one line').toBe(1);
				expect(Math.abs(row.weekY - row.timingY), 'day and time share a line').toBeLessThanOrEqual(2);
				expect(row.placeY, 'place sits underneath').toBeGreaterThan(row.weekY + 8);
				expect(row.placeY - row.weekY, 'place sits close under the day (no big gap)').toBeLessThan(34);
				expect(row.timingX, 'time is to the right of the day').toBeGreaterThan(row.weekX);
				expect(row.timingRight, 'time stays inside its card').toBeLessThanOrEqual(row.rowRight - 8);
				expect(row.rowLeft, 'card inside the panel').toBeGreaterThanOrEqual(info.panelLeft);
				expect(row.rowRight, 'card inside the panel').toBeLessThanOrEqual(info.panelRight);
			}
			expect(info.sideways).toBe(false);
		});
	}

	for (const width of [480, 768, 1020, 1440]) {
		test(`${width}px: a normal table with headings, day, place and time side by side`, async ({ page }) => {
			await open(page, width);
			const info = await rowsInfo(page);
			expect(info.headWidth).toBeGreaterThan(200);
			for (const row of info.rows) {
				expect(row.display).toBe('table-row');
				expect(Math.abs(row.weekY - row.placeY)).toBeLessThanOrEqual(2);
				expect(Math.abs(row.weekY - row.timingY)).toBeLessThanOrEqual(2);
				expect(row.weekLines).toBe(1);
				expect(row.timingLines).toBe(1);
			}
			expect(info.sideways).toBe(false);
		});
	}
});
