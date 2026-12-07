import { expect, test } from '@playwright/test';

/** The About page shows where the doctor sees patients: every chamber and the online consultation, in both languages. */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const BANGLA = /[ঀ-৲৴-৿]/;

test.describe('About page: where I see patients', () => {
	test('shows a card for each chamber and for the online consultation, with address, days, hours and fee', async ({ page }) => {
		await page.goto('/about');
		const section = page.locator('#about-chambers');
		await section.scrollIntoViewIfNeeded();
		await expect(page.locator('#about-chambers-heading')).toHaveText('Where I See Patients');
		const cards = section.locator('[data-chamber-card]');
		await expect(cards).toHaveCount(3);
		await expect(cards.nth(0)).toContainText('Popular Clinic');
		await expect(cards.nth(0).locator('[data-chamber-address]')).toContainText('120 Market Street');
		await expect(cards.nth(0).locator('[data-chamber-days]')).toHaveText('Mon to Fri');
		await expect(cards.nth(0).locator('[data-chamber-hours]')).toContainText('11:00');
		await expect(cards.nth(0).locator('[data-chamber-fee]')).toHaveText('৳800');
		await expect(cards.nth(1)).toContainText('City Care Chamber');
		await expect(section.locator('[data-chamber-card="online"] [data-chamber-fee]')).toHaveText('৳600 / ৳800 / ৳1000');
	});

	test('the Book an Appointment button opens the booking page', async ({ page }) => {
		await page.goto('/about');
		await page.locator('[data-chambers-book]').click();
		await expect(page).toHaveURL(/\/book-appointment$/);
	});

	test('in Bangla every word is Bangla, and the button opens the Bangla booking page', async ({ page }) => {
		await page.goto('/bn/about');
		const section = page.locator('#about-chambers');
		await section.scrollIntoViewIfNeeded();
		await expect(page.locator('#about-chambers-heading')).toHaveText('আমি যেখানে রোগী দেখি');
		for (const day of await section.locator('[data-chamber-days]').evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ''))) expect(day).toMatch(BANGLA);
		for (const hours of await section.locator('[data-chamber-hours]').evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ''))) {
			expect(hours).toMatch(BANGLA);
			expect(hours).not.toMatch(/[A-Za-z]/);
		}
		await expect(section.locator('[data-chambers-book]')).toHaveAttribute('href', '/bn/book-appointment');
	});

	for (const width of WIDTHS) {
		test(`at ${width}px the cards fit: no sideways scroll, and the cards do not cut their text`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/about');
			await page.locator('#about-chambers').scrollIntoViewIfNeeded();
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
			const clipped = await page.evaluate(() =>
				[...document.querySelectorAll('#about-chambers [data-chamber-card]')].filter((card) => card.scrollWidth > card.clientWidth + 1).length,
			);
			expect(clipped).toBe(0);
		});
	}
});
