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
