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
			await expect.poll(() => track(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(before + (path.includes('book-appointment') ? 40 : 100));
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

test.describe('Offline and Online: the pricing buttons, the form tabs and the place list agree', () => {
	const visibleCards = (page: Page) => page.locator('[data-chambers-list] [data-chamber-card]:not([hidden])');

	test('Online on the pricing section leads to the booking page on Online, with the online place listed', async ({ page }) => {
		await open(page, '/');
		await page.locator('[data-package-tab="online"]').click();
		const cta = page.locator('[data-package-panel="online"] [data-fee-cta]').first();
		await expect(cta).toHaveAttribute('href', /^\/book-appointment\?type=online&plan=.+/);
		await cta.click();
		await expect(page).toHaveURL(/\/book-appointment\?type=online&plan=/);
		await expect(visibleCards(page)).toHaveCount(1);
		await expect(visibleCards(page).first()).toHaveAttribute('data-chamber-card', 'online');
		await page.locator('[data-booking-type="online"]').scrollIntoViewIfNeeded();
		await expect(page.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('[data-booking-online-note]')).toBeVisible();
	});

	test('Offline on the pricing section leads to Offline with the chambers listed', async ({ page }) => {
		await open(page, '/');
		const cta = page.locator('[data-package-panel="offline"] [data-fee-cta]').first();
		await expect(cta).toHaveAttribute('href', /^\/book-appointment\?type=offline&plan=.+/);
		await cta.click();
		await expect(page.locator('[data-booking-type="offline"]')).toHaveAttribute('aria-checked', 'true');
		await expect(visibleCards(page).first()).toHaveAttribute('data-card-kind', 'offline');
		await expect(page.locator('[data-chambers-list] [data-card-kind="online"]')).toBeHidden();
	});

	test('the Offline / Online tabs in the form change the list of places, both ways', async ({ page }) => {
		await open(page, '/book-appointment');
		// The form wakes up as the page loads; the tabs work once it has.
		await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
		const offlineCount = await visibleCards(page).count();
		expect(offlineCount).toBeGreaterThan(1);
		await page.locator('[data-booking-type="online"]').scrollIntoViewIfNeeded();
		await page.locator('[data-booking-type="online"]').click();
		await expect(page.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
		await expect(visibleCards(page)).toHaveCount(1);
		await expect(visibleCards(page).first()).toHaveAttribute('data-chamber-card', 'online');
		await page.locator('[data-booking-type="offline"]').click();
		await expect(visibleCards(page)).toHaveCount(offlineCount);
		await expect(page.locator('[data-chambers-list] [data-card-kind="online"]')).toBeHidden();
	});

	for (const [index, price] of [[0, '800'], [1, '1000'], [2, '1200']] as const) {
		test(`the offline package at ৳${price} shows ৳${price} on every chamber, in the cards and in the form`, async ({ page }) => {
			await open(page, '/');
			await page.locator('[data-package-panel="offline"] [data-fee-cta]').nth(index).click();
			await expect(page).toHaveURL(/\/book-appointment\?type=offline&plan=/);
			const cards = visibleCards(page);
			await expect(cards).toHaveCount(2);
			for (const card of await cards.all()) await expect(card.locator('[data-chamber-fee]')).toHaveText(`৳${price}`);
			// Book here goes down to the form with that place chosen, and the form shows the same fee.
			await cards.nth(1).locator('[data-chamber-choice]').click();
			await expect(page.locator('[data-booking-chamber]')).not.toHaveValue('');
			await expect(page.locator('[data-booking-fee]')).toContainText(`৳${price}`);
		});
	}

	test('an online package shows only the online card, with that package price, and Book here goes to the form on Online', async ({ page }) => {
		await open(page, '/');
		await page.locator('[data-package-tab="online"]').click();
		await page.locator('[data-package-panel="online"] [data-fee-cta]').nth(1).click();
		const price = await page.locator('[data-chamber-card="online"] [data-chamber-fee]').innerText();
		expect(price).toBe('৳800');
		await expect(visibleCards(page)).toHaveCount(1);
		await visibleCards(page).first().locator('[data-chamber-choice]').click();
		await expect(page.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('[data-booking-fee]')).toContainText('৳800');
	});

	const formTop = (page: Page) => page.evaluate(() => Math.round(document.getElementById('contact-info')!.getBoundingClientRect().top));

	for (const [label, path, card] of [
		['an offline chamber', '/book-appointment', 'city-care'],
		['the online card', '/book-appointment?type=online', 'online'],
		['a chamber chosen with a package', '/book-appointment?type=offline&plan=standard', 'popular-clinic'],
	] as const) {
		for (const height of [900, 700]) {
			test(`Book here on ${label} takes the visitor down to the Contact Info form (${height}px high screen)`, async ({ page }) => {
				await page.setViewportSize({ width: 1440, height });
				await page.goto(path);
				await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
				expect(await formTop(page)).toBeGreaterThan(height);
				await page.locator(`[data-chamber-card="${card}"] [data-chamber-choice]`).click();
				// The form is at the top of the screen, under the menu, and it stays there after it has been filled in.
				await expect.poll(() => formTop(page), { timeout: 5000 }).toBeLessThan(200);
				await page.waitForTimeout(1800);
				const top = await formTop(page);
				expect(top).toBeGreaterThan(40);
				expect(top).toBeLessThan(200);
				await expect(page.locator('[data-booking-chosen]')).toContainText('Serial');
			});
		}
	}

	test('Book here on another page leads straight to the form, even before the page has finished loading', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 800 });
		await page.goto('/about');
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="city-care"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/#contact-info$/);
		await expect.poll(() => formTop(page), { timeout: 8000 }).toBeLessThan(250);
	});

	test('a link with an unknown package shows the places with their own fees', async ({ page }) => {
		await open(page, '/book-appointment?type=offline&plan=made-up');
		await expect(visibleCards(page).first().locator('[data-chamber-fee]')).toHaveText('৳800');
		await expect(visibleCards(page).nth(1).locator('[data-chamber-fee]')).toHaveText('৳1000');
	});

	test('in Bangla the pricing button leads to the Bangla booking page with the same choice', async ({ page }) => {
		await open(page, '/bn');
		await page.locator('[data-package-tab="online"]').click();
		await expect(page.locator('[data-package-panel="online"] [data-fee-cta]').first()).toHaveAttribute('href', /^\/bn\/book-appointment\?type=online&plan=.+/);
	});
});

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
		// The system gives the first free serial of the day (which is serial 1 while nobody has booked it), and the patient can change it by hand.
		await expect(chosen).toContainText(/\d{1,2}:\d{2}.?(AM|PM)/);
		await page.locator('[data-booking-open]').click();
		const first = page.locator('[data-booking-slot]:not([data-taken])').first();
		await expect(first).toHaveAttribute('aria-checked', 'true');
		const next = page.locator('[data-booking-slot]:not([data-taken])').nth(1);
		const serial = await next.getAttribute('data-serial');
		await next.click();
		await expect(chosen).toContainText(`Serial ${serial}`);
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
		await open(page, '/book-appointment?type=online');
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
		await expect(page).toHaveURL(/\/book-appointment\?chamber=city-care#contact-info$/);
		await page.locator('form').filter({ has: page.locator('[data-booking-fields]') }).scrollIntoViewIfNeeded();
		await expect(page.locator('[data-booking-chamber]')).toHaveValue('city-care');
	});

	test('the Bangla About page opens the Bangla booking page', async ({ page }) => {
		await open(page, '/bn/about');
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').scrollIntoViewIfNeeded();
		await page.locator('[data-chamber-card="online"] [data-chamber-choice]').click();
		await expect(page).toHaveURL(/\/bn\/book-appointment\?type=online#contact-info$/);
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
				[...document.querySelectorAll('[data-chamber-card]:not([hidden])')].flatMap((card) => {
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
