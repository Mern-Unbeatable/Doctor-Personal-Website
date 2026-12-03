import { expect, test, type Page } from '@playwright/test';

/**
 * Where the doctor sees patients, as a row of cards that scrolls sideways with arrows (About page and the Schedule a
 * check-up page). A card's "Book here" picks that place in the booking form.
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function open(page: Page, path: string, width = 1440) {
	await page.setViewportSize({ width, height: 900 });
	await page.goto(path);
	await page.evaluate(() => document.fonts.ready);
}

const track = (page: Page) => page.locator('[data-chamber-carousel] [data-carousel-track]').first();
const next = (page: Page) => page.locator('[data-chamber-carousel] [data-carousel-next]').first();
const prev = (page: Page) => page.locator('[data-chamber-carousel] [data-carousel-prev]').first();

for (const path of ['/about', '/book-appointment', '/bn/about', '/bn/book-appointment']) {
	test.describe(`cards on ${path}`, () => {
		test('there is a card for each place and one for the online consultation', async ({ page }) => {
			await open(page, path);
			await track(page).scrollIntoViewIfNeeded();
			await expect(page.locator('[data-chamber-card]')).toHaveCount(3);
			await expect(page.locator('[data-chamber-card="online"] [data-chamber-fee]')).toHaveText('৳600');
			for (const card of await page.locator('[data-chamber-card]').all()) {
				await expect(card.locator('[data-chamber-days]')).not.toHaveText('');
				await expect(card.locator('[data-chamber-hours]')).not.toHaveText('');
				await expect(card.locator('[data-chamber-fee]')).not.toHaveText('');
			}
		});

		test('the arrows move to the next card and back, and switch off at the ends', async ({ page }) => {
			await open(page, path, 768);
			await track(page).scrollIntoViewIfNeeded();
			await expect(prev(page)).toBeDisabled();
			await expect(next(page)).toBeEnabled();
			const before = await track(page).evaluate((el) => el.scrollLeft);
			await next(page).click();
			await expect.poll(() => track(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(before + 100);
			await expect(prev(page)).toBeEnabled();
			for (let step = 0; step < 4 && (await next(page).isEnabled()); step += 1) {
				await next(page).click();
				await page.waitForTimeout(450);
			}
			await expect(next(page)).toBeDisabled();
			await prev(page).click();
			await expect(next(page)).toBeEnabled();
		});

		test('a card can also be swiped or scrolled: the cards snap into place', async ({ page }) => {
			await open(page, path, 375);
			await track(page).scrollIntoViewIfNeeded();
			const style = await track(page).evaluate((el) => ({ snap: getComputedStyle(el).scrollSnapType, overflow: getComputedStyle(el).overflowX }));
			expect(style.snap).toContain('x');
			expect(style.overflow).toBe('auto');
		});
	});
}

test.describe('Schedule a check-up: Book here picks the place in the form', () => {
	test('a chamber card chooses that chamber, and the form shows its address and fee', async ({ page }) => {
		await open(page, '/book-appointment');
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/\/book-appointment$/);
		const select = page.locator('[data-booking-chamber]');
		await expect(select).toHaveValue('city-care');
		await expect(page.locator('[data-booking-location]')).toContainText('45 Mission Road');
		await expect(page.locator('[data-booking-fee]')).toContainText('৳1000');
		await expect(page.locator('[data-booking-type="offline"]')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('[data-booking-date]')).toBeEnabled();
	});

	test('Book here also picks the first open day and the next free serial, 10 minutes each, and says so', async ({ page }) => {
		await open(page, '/book-appointment');
		await page.locator('[data-chamber-card="popular-clinic"] [data-chamber-choice]').click();
		const chosen = page.locator('[data-booking-chosen]');
		await expect(chosen).toContainText('Serial');
		await expect(page.locator('[data-booking-auto]')).toBeVisible();
		// The first serial is the opening time, and the form can still be changed by hand.
		await expect(chosen).toContainText(/11:00.?AM/);
		await page.locator('[data-booking-open]').click();
		const next = page.locator('[data-booking-slot]:not([data-taken])').nth(1);
		await next.click();
		await expect(chosen).toContainText('Serial 2');
		await expect(page.locator('[data-booking-auto]')).toHaveCount(0);
	});

	test('choosing a day by hand also gives the next free serial', async ({ page }) => {
		await open(page, '/book-appointment');
		await page.locator('[data-chamber-card="popular-clinic"] [data-chamber-choice]').click();
		await page.locator('[data-booking-open]').click();
		const dates = page.locator('[data-booking-date] option');
		await page.locator('[data-booking-date]').selectOption({ index: 2 });
		await expect(page.locator('[data-booking-slot][aria-checked="true"]')).toHaveCount(1);
		await expect(page.locator('[data-booking-confirm]')).toBeEnabled();
		void dates;
	});

	test('the online card chooses the online video consultation', async ({ page }) => {
		await open(page, '/book-appointment');
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').click();
		await expect(page.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('[data-booking-fee]')).toContainText('৳600');
	});

	test('a place can be changed again by another card', async ({ page }) => {
		await open(page, '/book-appointment');
		await page.locator('[data-chamber-card="popular-clinic"] [data-chamber-choice]').click();
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('popular-clinic');
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').click();
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('city-care');
	});

	test('in Bangla it works the same', async ({ page }) => {
		await open(page, '/bn/book-appointment');
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/\/bn\/book-appointment$/);
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('city-care');
	});
});

test.describe('from the About page and from a link', () => {
	test('Book here on the About page opens the booking page with that place chosen', async ({ page }) => {
		await open(page, '/about');
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/\/book-appointment\?chamber=city-care$/);
		await page.locator('form').filter({ has: page.locator('[data-booking-fields]') }).scrollIntoViewIfNeeded();
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('city-care');
	});

	test('the Bangla About page opens the Bangla booking page', async ({ page }) => {
		await open(page, '/bn/about');
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/\/bn\/book-appointment\?type=online$/);
		await page.locator('form').filter({ has: page.locator('[data-booking-fields]') }).scrollIntoViewIfNeeded();
		await expect(page.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
	});

	test('a link with a place that does not exist is ignored', async ({ page }) => {
		await open(page, '/book-appointment?chamber=nowhere');
		await page.locator('form').filter({ has: page.locator('[data-booking-fields]') }).scrollIntoViewIfNeeded();
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('');
	});
});

for (const path of ['/about', '/book-appointment']) {
	for (const width of WIDTHS) {
		test(`at ${width}px ${path}: no sideways scroll, no text cut off, and the hours never touch the fee line`, async ({ page }) => {
			await open(page, path, width);
			await track(page).scrollIntoViewIfNeeded();
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
			const problems = await page.evaluate(() =>
				[...document.querySelectorAll('[data-chamber-card]')].flatMap((card) => {
					const cardBox = card.getBoundingClientRect();
					const footer = card.querySelector('[data-chamber-choice]')!.getBoundingClientRect();
					const hours = card.querySelector('[data-chamber-hours]')!.getBoundingClientRect();
					const out: string[] = [];
					if (hours.bottom > footer.top - 16) out.push('hours too close to the button');
					if (footer.bottom > cardBox.bottom) out.push('button leaves the card');
					for (const el of card.querySelectorAll('dd, h3, a')) if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.tagName} is cut`);
					return out;
				}),
			);
			expect(problems).toEqual([]);
		});
	}
}

test('the cards in one row are the same height', async ({ page }) => {
	await open(page, '/about', 1440);
	await track(page).scrollIntoViewIfNeeded();
	const heights = await page.locator('[data-chamber-card]').evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)));
	expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
});
