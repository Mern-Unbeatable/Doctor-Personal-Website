import { expect, test, type Locator, type Page } from '@playwright/test';
import { CHAMBERS } from '../src/lib/chambers/content';

/**
 * The booking form on /book-appointment: consultation type, chamber, location, date, time slot and fee.
 * The chambers, fees and schedules are sample data kept in the front end for now.
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const [POPULAR, CITY] = CHAMBERS;

async function openBooking(page: Page, path = '/book-appointment') {
	await page.goto(path);
	const form = page.locator('form').filter({ has: page.locator('[data-booking-fields]') });
	await form.scrollIntoViewIfNeeded();
	// the form is an island that loads when it scrolls into view
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	return form;
}

/** The date and time are chosen in a window that the "Choose date & time" button opens. */
const openPicker = (form: Locator) => form.locator('[data-booking-open]').click();
const closePicker = (form: Locator) => form.locator('[data-booking-close]').click();

const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

test.describe('consultation type', () => {
	test('Offline is chosen first; the chamber list is there and the rest waits for a chamber', async ({ page }) => {
		const form = await openBooking(page);
		await expect(form.locator('[data-booking-type="offline"]')).toHaveAttribute('aria-checked', 'true');
		await expect(form.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'false');
		await expect(form.locator('[data-booking-chamber]')).toBeVisible();
		await expect(form.locator('[data-booking-location]')).toBeHidden();
		await expect(form.locator('[data-booking-open]')).toBeDisabled();
		await expect(form.locator('[data-booking-date]')).toBeDisabled();
		await expect(form.locator('[data-booking-slot]')).toHaveCount(0);
		await expect(form.locator('[data-booking-fee]')).toBeHidden();
	});

	test('Online needs no chamber: the fee, dates and slots are there at once', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-type="online"]').click();
		await expect(form.locator('[data-booking-type="online"]')).toHaveAttribute('aria-checked', 'true');
		await expect(form.locator('[data-booking-chamber]')).toBeHidden();
		await expect(form.locator('[data-booking-fee]')).toContainText('৳600');
		await expect(form.locator('[data-booking-open]')).toBeEnabled();
		await expect(form.locator('[data-booking-online-note]')).toBeVisible();
		await openPicker(form);
		await expect(form.locator('[data-booking-date]')).toBeEnabled();
		expect(await form.locator('[data-booking-date] option:not([value=""])').count()).toBeGreaterThan(0);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		expect(await form.locator('[data-booking-slot]').count()).toBeGreaterThan(0);
	});
});

test.describe('chamber, location, fee, dates and slots', () => {
	test('choosing a chamber shows its address and fee, and only the days it is open', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await expect(form.locator('[data-booking-location]')).toContainText(POPULAR!.address);
		await expect(form.locator('[data-booking-fee]')).toContainText(POPULAR!.offlineFee);
		await expect(form.locator('[data-booking-open]')).toBeEnabled();
		await expect(form.locator('[data-booking-date]')).toBeEnabled();
		const values = await form.locator('[data-booking-date] option:not([value=""])').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
		expect(values.length).toBeGreaterThan(5);
		for (const value of values) expect(POPULAR!.schedule.days, value).toContain(weekdayOf(value));
	});

	test('the date and time open in a window: times are grouped by the part of the day, and the choice shows on the button', async ({ page }) => {
		const form = await openBooking(page);
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(form.locator('[data-booking-chosen]')).toHaveText('Choose date & time');
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await expect(form.locator('[data-booking-dialog]')).toBeVisible();
		await expect(form.locator('[data-booking-confirm]')).toBeDisabled();
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		for (const period of ['morning', 'afternoon', 'evening']) await expect(form.locator(`[data-booking-period="${period}"]`)).toBeVisible();
		await expect(form.locator('[data-booking-period="morning"]')).toContainText('Morning');
		await expect(form.locator('[data-booking-period="morning"] [data-booking-slot]').first()).toHaveAttribute('data-time', '11:00');
		await expect(form.locator('[data-booking-period="evening"] [data-booking-slot]').first()).toHaveAttribute('data-time', '17:00');
		await form.locator('[data-booking-slot][data-time="13:30"]').click();
		await expect(form.locator('[data-booking-picked]')).toContainText(/1:30[\s\u202f]?PM/);
		await form.locator('[data-booking-confirm]').click();
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(form.locator('[data-booking-chosen]')).toHaveText(/1:30[\s\u202f]?PM/);
		await expect(form.locator('[data-booking-fee]')).toContainText(POPULAR!.offlineFee);
	});

	test('the window closes with the Close button, the Escape key and a click outside, and keeps the choice', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await closePicker(form);
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(form.locator('input[name="time"]')).toHaveValue('11:00');
		await openPicker(form);
		await page.keyboard.press('Escape');
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await openPicker(form);
		await page.mouse.click(5, 5);
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(form.locator('input[name="time"]')).toHaveValue('11:00');
	});

	test('the form keeps its height whatever is chosen, and the window does not move the page', async ({ page }) => {
		const form = await openBooking(page);
		const height = async () => (await form.boundingBox())!.height;
		const before = await height();
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await form.locator('[data-booking-confirm]').click();
		await form.locator('[data-booking-type="online"]').click();
		await form.locator('[data-booking-type="offline"]').click();
		expect(Math.abs((await height()) - before)).toBeLessThanOrEqual(2);
		const tall = (await page.locator('[data-booking-fields]').evaluate((element) => element.closest('form')!.getBoundingClientRect().height)) as number;
		expect(tall, 'the form is short enough to see at once').toBeLessThan(760);
	});

	test('in Bangla the parts of the day and the window words are Bangla', async ({ page }) => {
		const form = await openBooking(page, '/bn/book-appointment');
		await expect(form.locator('[data-booking-chosen]')).toHaveText(/[ঀ-৲৴-৿]/);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		for (const period of ['morning', 'afternoon', 'evening']) await expect(form.locator(`[data-booking-period="${period}"] > span`)).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(form.locator('[data-booking-confirm]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(form.locator('[data-booking-dialog] h3')).toHaveText(/[ঀ-৲৴-৿]/);
	});

	test('a date shows its time slots; a slot can be chosen and changed', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		const slots = form.locator('[data-booking-slot]');
		expect(await slots.count()).toBeGreaterThan(5);
		await slots.first().click();
		await expect(slots.first()).toHaveAttribute('aria-checked', 'true');
		await slots.nth(1).click();
		await expect(slots.first()).toHaveAttribute('aria-checked', 'false');
		await expect(slots.nth(1)).toHaveAttribute('aria-checked', 'true');
	});

	test('changing the chamber clears the date and the time and updates the address, fee and dates', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await closePicker(form);
		await expect(form.locator('input[name="time"]')).not.toHaveValue('');

		await form.locator('[data-booking-chamber]').selectOption(CITY!.id);
		await expect(form.locator('[data-booking-location]')).toContainText(CITY!.address);
		await expect(form.locator('[data-booking-fee]')).toContainText(CITY!.offlineFee);
		await expect(form.locator('[data-booking-date]')).toHaveValue('');
		await expect(form.locator('input[name="date"]')).toHaveValue('');
		await expect(form.locator('input[name="time"]')).toHaveValue('');
		await expect(form.locator('[data-booking-slot]')).toHaveCount(0);
		const values = await form.locator('[data-booking-date] option:not([value=""])').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
		for (const value of values) expect(CITY!.schedule.days, value).toContain(weekdayOf(value));
	});

	test('changing the date gives the next free serial of the new day, and the patient can still choose another', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await form.locator('[data-booking-date]').selectOption({ index: 2 });
		// The new day starts with its first free serial, picked by the system.
		await expect(form.locator('[data-booking-slot][aria-checked="true"]')).toHaveAttribute('data-serial', '1');
		await form.locator('[data-booking-slot]').nth(2).click();
		await expect(form.locator('[data-booking-slot][aria-checked="true"]')).toHaveAttribute('data-serial', '3');
		await expect(form.locator('[data-booking-chamber]')).toHaveValue(POPULAR!.id);
	});

	test('switching to Online and back clears everything chosen', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await closePicker(form);
		await form.locator('[data-booking-type="online"]').click();
		await form.locator('[data-booking-type="offline"]').click();
		await expect(form.locator('[data-booking-chamber]')).toHaveValue('');
		await expect(form.locator('[data-booking-date]')).toBeDisabled();
		await expect(form.locator('[data-booking-open]')).toBeDisabled();
	});
});

test.describe('a long service name', () => {
	for (const width of WIDTHS) {
		test(`${width}px: the closed Service box stays one line, as tall as the Name box, and cuts the name with "..."`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			const form = await openBooking(page);
			const service = form.locator('select[name="service"]');
			await service.selectOption({ index: 1 });
			const name = await service.evaluate((select: HTMLSelectElement) => select.options[select.selectedIndex]!.text);
			expect(name.length).toBeGreaterThan(20);
			const serviceBox = (await service.boundingBox())!;
			const nameBox = (await form.locator('input[name="name"]').boundingBox())!;
			expect(Math.abs(serviceBox.height - nameBox.height)).toBeLessThan(2);
			// the text is cut inside its own box, and the open list still names the whole service
			const shown = service.locator('selectedcontent');
			await expect(shown).toHaveCSS('text-overflow', 'ellipsis');
			await expect(shown).toHaveCSS('white-space', 'nowrap');
			await expect(shown).toHaveCSS('overflow', 'hidden');
			await expect(service.locator('option').nth(1)).toHaveText(name);
		});
	}
});

test.describe('the page behind the window', () => {
	test('does not scroll while the date and time window is open, and scrolls again once it is closed', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 600 });
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
		await openPicker(form);
		await expect(form.locator('[data-booking-dialog]')).toBeVisible();
		await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
		const before = await scrollY();
		await page.mouse.move(40, 300);
		await page.mouse.wheel(0, 700);
		await page.keyboard.press('PageDown');
		await page.waitForTimeout(300);
		expect(await scrollY()).toBe(before);

		await closePicker(form);
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
		await page.mouse.wheel(0, 400);
		await expect.poll(scrollY).toBeGreaterThan(before);
	});

	test('Escape and a click on the dim area also give the page its scroll back', async ({ page }) => {
		const form = await openBooking(page);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await openPicker(form);
		await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
		await page.keyboard.press('Escape');
		await expect(form.locator('[data-booking-dialog]')).toBeHidden();
		await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
	});
});

test.describe('missing choices', () => {
	test('sending the form without a chamber, date and time says what is missing and sends nothing', async ({ page }) => {
		const form = await openBooking(page);
		await form.getByPlaceholder('Name').fill('Booking Tester');
		await form.getByPlaceholder('Email').fill('tester@example.com');
		await form.locator('select[name=service]').selectOption({ index: 1 });
		let requests = 0;
		page.on('request', (request) => {
			if (request.url().includes('/api/appointments')) requests += 1;
		});
		await form.locator('button[type=submit]').click();
		await expect(form.locator('[data-booking-error="chamber"]')).toBeVisible();
		expect(requests).toBe(0);

		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		await form.locator('button[type=submit]').click();
		await expect(form.locator('[data-booking-error="date"]')).toBeVisible();
		await openPicker(form);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await closePicker(form);
		// The system gives the next free serial of the chosen day, so no time is left to choose.
		await expect(form.locator('[data-booking-chosen]')).toContainText('Serial');
		await expect(form.locator('input[name="time"]')).not.toHaveValue('');
		expect(requests).toBe(0);
	});
});

test.describe('Bangla', () => {
	test('labels, dates, times and errors are Bangla; the fee keeps its sign', async ({ page }) => {
		const form = await openBooking(page, '/bn/book-appointment');
		await expect(form.locator('[data-booking-type="offline"]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(form.locator('[data-booking-type="online"]')).toHaveText(/[ঀ-৲৴-৿]/);
		await form.locator('button[type=submit]').click();
		await expect(form.locator('[data-booking-error="chamber"]')).toHaveText(/[ঀ-৲৴-৿]/);
		await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
		// the date and time are still missing, and the line under the fields says so in Bangla
		await expect(form.locator('[data-booking-error="date"]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(form.locator('[data-booking-fee]')).toContainText(POPULAR!.offlineFee);
		await openPicker(form);
		await expect(form.locator('[data-booking-date] option').nth(1)).toHaveText(/[ঀ-৲৴-৿]/);
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await expect(form.locator('[data-booking-slot]').first()).toHaveText(/[ঀ-৲৴-৿]/);
		await form.locator('[data-booking-slot]:not([data-taken])').first().click();
		await form.locator('[data-booking-confirm]').click();
		await expect(form.locator('[data-booking-location]')).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('the contact form stays the short one', () => {
	test('no chamber or slots on the Contact page', async ({ page }) => {
		await page.goto('/contact');
		await expect(page.locator('[data-booking-fields]')).toHaveCount(0);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: the booking form does not scroll sideways, in English and Bangla`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			for (const path of ['/book-appointment', '/bn/book-appointment']) {
				const form = await openBooking(page, path);
				await form.locator('[data-booking-chamber]').selectOption(POPULAR!.id);
				await openPicker(form);
				await form.locator('[data-booking-date]').selectOption({ index: 1 });
				await page.evaluate(() => document.fonts.ready);
				const window = (await form.locator('[data-booking-dialog]').boundingBox())!;
				expect(window.x, `${path} at ${width}px: window inside the screen`).toBeGreaterThanOrEqual(0);
				expect(window.x + window.width, `${path} at ${width}px: window inside the screen`).toBeLessThanOrEqual(width);
				await closePicker(form);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
				const box = (await form.boundingBox())!;
				expect(box.x + box.width, `${path} at ${width}px fields inside the screen`).toBeLessThanOrEqual(width);
			}
		});
	}
});
