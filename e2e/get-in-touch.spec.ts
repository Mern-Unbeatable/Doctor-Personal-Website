import { expect, test } from '@playwright/test';

/**
 * The line box has extra space below the glyphs (descenders), so the visual centre of
 * "for Appointment" sits a few pixels below the box centre. The field must land there.
 */
const MIN_BELOW_BOX_CENTRE_PX = 2;
const MAX_BELOW_BOX_CENTRE_PX = 10;

test.describe('Get in touch banner', () => {
	test('phone field sits at the visual centre of the "for Appointment" line on wide screens', async ({ page }) => {
		await page.setViewportSize({ width: 1400, height: 800 });
		await page.goto('/');

		const secondLine = page.locator('#get-in-touch-heading span').nth(1);
		const form = page.locator('#get-in-touch form');
		await secondLine.scrollIntoViewIfNeeded();
		// Measure only once web fonts have loaded, otherwise line boxes still have fallback metrics.
		await page.evaluate(() => document.fonts.ready);

		const line = await secondLine.boundingBox();
		const field = await form.boundingBox();
		expect(line).not.toBeNull();
		expect(field).not.toBeNull();

		const lineCenter = line!.y + line!.height / 2;
		const fieldCenter = field!.y + field!.height / 2;
		const below = fieldCenter - lineCenter;
		expect(below).toBeGreaterThanOrEqual(MIN_BELOW_BOX_CENTRE_PX);
		expect(below).toBeLessThanOrEqual(MAX_BELOW_BOX_CENTRE_PX);
	});

	test('on small screens the field stacks below the heading', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 800 });
		await page.goto('/');

		const heading = await page.locator('#get-in-touch-heading').boundingBox();
		const field = await page.locator('#get-in-touch form').boundingBox();
		expect(field!.y).toBeGreaterThan(heading!.y + heading!.height - 1);
	});
});
