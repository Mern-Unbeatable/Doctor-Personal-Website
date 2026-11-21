import { expect, test, type Page } from '@playwright/test';

/** Fills the form with a valid request. The save endpoint is mocked, so no real appointment is created. */
async function fillValid(page: Page) {
	const form = page.locator('form[action^="mailto:"]');
	await form.getByPlaceholder('Name').fill('Jane Doe');
	await form.getByPlaceholder('Email').fill('jane@example.com');
	await form.locator('input[name="phone"]').fill('01712-345678');
	await form.locator('select[name="service"]').selectOption({ index: 1 });
	await form.getByPlaceholder('Message').fill('Hello doctor');
	// the booking page also needs a chamber, a date and a time
	if (await form.locator('[data-booking-fields]').count()) {
		await form.locator('[data-booking-chamber]').selectOption({ index: 1 });
		await form.locator('[data-booking-open]').click();
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await form.locator('[data-booking-confirm]').click();
	}
	return form;
}

test('the contact form has a Chamber dropdown listing the clinics, and the chosen one is sent', async ({ page }) => {
	let saved: Record<string, string> | undefined;
	await page.route('**/api/appointments', async (route) => {
		saved = route.request().postDataJSON();
		await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"apt-test"}' });
	});
	await page.goto('/contact');
	await page.locator('form[action^="mailto:"]').scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
	const form = page.locator('form[action^="mailto:"]');
	const chamber = form.locator('select[data-chamber-choice]');
	const names = await chamber.locator('option:not([value=""])').allInnerTexts();
	expect(names.length).toBeGreaterThan(0);
	await form.getByPlaceholder('Name').fill('Jane Doe');
	await form.getByPlaceholder('Email').fill('jane@example.com');
	await form.locator('input[name="phone"]').fill('01712-345678');
	await form.locator('select[name="service"]').selectOption({ index: 1 });
	await chamber.selectOption({ index: 1 });
	await form.getByRole('button', { name: /book appointment/i }).click();
	await expect(form.locator('[data-form-result="saved"]')).toBeVisible();
	expect(saved?.message).toContain(names[0]!.trim());
});

test('changing the chamber in Work Hours does not move the photo, the details panel or the form fields', async ({ page }) => {
	await page.goto('/contact');
	const hours = page.locator('select[data-hours-chamber]');
	const spots = () =>
		page.evaluate(() =>
			['[data-contact-details]', '[data-contact-grid] figure', 'form[action^="mailto:"] input[name="name"]', 'form[action^="mailto:"] button[type="submit"]'].map((selector) => {
				const box = document.querySelector(selector)!.getBoundingClientRect();
				return [box.top, box.height];
			}),
		);
	const before = await spots();
	const total = await hours.locator('option').count();
	for (let index = 1; index < total; index += 1) {
		await hours.selectOption({ index });
		expect(await spots(), `after choosing chamber ${index + 1}`).toEqual(before);
	}
});

test('Work Hours has a chamber dropdown that shows the time of that clinic, in step with the form dropdown', async ({ page }) => {
	await page.goto('/contact');
	const hours = page.locator('select[data-hours-chamber]');
	const items = page.locator('[data-chamber-hours]');
	const names = await hours.locator('option').allInnerTexts();
	expect(names.length).toBeGreaterThan(1);
	await expect(page.locator('[data-chamber-hours]:visible')).toHaveCount(1);
	await expect(items.first()).toBeVisible();
	await hours.selectOption({ index: 1 });
	await expect(items.nth(1)).toBeVisible();
	await expect(items.first()).toBeHidden();
	await expect(items.nth(1)).toContainText(/[0-9]/);
	await page.locator('form[action^="mailto:"]').scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
	await page.locator('select[data-chamber-choice]').selectOption({ index: 1 });
	await expect(items.first()).toBeVisible();
	await expect(hours).toHaveValue(await items.first().getAttribute('data-chamber-hours') ?? '');
});

for (const path of ['/book-appointment', '/contact']) {
	test.describe(`Appointment form on ${path}`, () => {
		test.beforeEach(async ({ page }) => {
			await page.goto(path);
			await page.locator('form[action^="mailto:"]').scrollIntoViewIfNeeded();
			// client:visible islands drop the `ssr` attribute once hydrated.
			await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
		});

		test('shows validation errors for an empty submission', async ({ page }) => {
			const form = page.locator('form[action^="mailto:"]');
			await form.getByRole('button', { name: /book appointment/i }).click();

			await expect(form.getByText('Please enter your name.')).toBeVisible();
			await expect(form.getByText('Please enter your email.')).toBeVisible();
			await expect(form.getByText('Please choose a service.')).toBeVisible();
			// the booking page takes a phone number if given; the short contact form needs one
			await expect(form.getByText('Please enter your phone number.')).toHaveCount(path === '/contact' ? 1 : 0);
		});

		test('the phone number field sits right under Email, and a wrong number is named', async ({ page }) => {
			const form = page.locator('form[action^="mailto:"]');
			const email = await form.locator('input[name="email"]').boundingBox();
			const phone = await form.locator('input[name="phone"]').boundingBox();
			expect(phone!.y).toBeGreaterThan(email!.y + email!.height - 1);
			expect(phone!.y - (email!.y + email!.height)).toBeLessThan(40);
			await form.locator('input[name="phone"]').fill('call me');
			await form.getByRole('button', { name: /book appointment/i }).click();
			await expect(form.getByText('Please enter a valid phone number.')).toBeVisible();
			await expect(form.locator('input[name="phone"]')).toHaveAttribute('aria-invalid', 'true');
		});

		test('the phone number has a country code in the same box, Bangladesh first, and the chosen code is sent', async ({ page }) => {
			let saved: Record<string, string> | undefined;
			await page.route('**/api/appointments', async (route) => {
				saved = route.request().postDataJSON();
				await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"apt-test"}' });
			});
			const form = await fillValid(page);
			const country = form.locator('[data-phone-country]');
			await expect(country).toHaveValue('+880');
			const box = await form.locator('[data-phone-field]').boundingBox();
			const select = await country.boundingBox();
			const number = await form.locator('input[name="phone"]').boundingBox();
			expect(select!.x).toBeLessThan(number!.x);
			expect(Math.abs(select!.y - number!.y)).toBeLessThanOrEqual(2);
			expect(number!.x + number!.width).toBeLessThanOrEqual(box!.x + box!.width + 1);
			await country.selectOption('+91');
			await form.locator('input[name="phone"]').fill('98765 43210');
			await form.getByRole('button', { name: /book appointment/i }).click();
			await expect(form.locator('[data-form-result="saved"]')).toBeVisible();
			expect(saved?.phone).toBe('+91 9876543210');
		});

		test('the country box shows only the code on one line, and the open list names each country', async ({ page }) => {
			const form = page.locator('form[action^="mailto:"]');
			const country = form.locator('[data-phone-country]');
			// what the closed box shows: the copy of the chosen option, which hides the country name
			const closed = await country.evaluate((el) => {
				const copy = el.querySelector('selectedcontent')!;
				const visible = [...copy.querySelectorAll('[data-cc-dial]')].map((node) => node.textContent);
				const name = copy.querySelector('[data-cc-name]');
				return { visible, nameHidden: !name || getComputedStyle(name).display === 'none' };
			});
			expect(closed).toEqual({ visible: ['+880'], nameHidden: true });
			const sizes = await form.evaluate((el) => {
				const select = el.querySelector('[data-phone-country]')!.getBoundingClientRect();
				const number = el.querySelector('input[name="phone"]')!.getBoundingClientRect();
				return { selectHeight: select.height, numberHeight: number.height };
			});
			expect(Math.abs(sizes.selectHeight - sizes.numberHeight), 'the code box is as tall as the number box: the code did not wrap').toBeLessThanOrEqual(2);
			await country.click();
			const list = await country.evaluate((el) => {
				const names = [...el.querySelectorAll('option [data-cc-name]')].map((node) => node.textContent);
				const field = el.closest('[data-phone-field]')!.getBoundingClientRect();
				return { names, open: el.matches(':open'), fieldLeft: field.left, fieldRight: field.right, viewport: innerWidth };
			});
			expect(list.names).toContain('Bangladesh');
			expect(list.names).toContain('United Arab Emirates');
			expect(list.open).toBe(true);
			await page.keyboard.press('Escape');
		});

		test('a Bangladesh number that is too short is named, and nothing is sent', async ({ page }) => {
			let sent = false;
			await page.route('**/api/appointments', async (route) => {
				sent = true;
				await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"x"}' });
			});
			const form = await fillValid(page);
			await form.locator('input[name="phone"]').fill('12345');
			await form.getByRole('button', { name: /book appointment/i }).click();
			await expect(form.getByText('Please enter a valid phone number.')).toBeVisible();
			expect(sent).toBe(false);
		});

		test('the dropdown lists the clinic services', async ({ page }) => {
			const options = await page.locator('form[action^="mailto:"] select[name="service"] option').allInnerTexts();
			expect(options.length).toBeGreaterThan(2);
			expect(options).toContain('General Medicine Consultation');
		});

		test('a valid request is saved and the visitor is told it was received', async ({ page }) => {
			let saved: Record<string, string> | undefined;
			await page.route('**/api/appointments', async (route) => {
				saved = route.request().postDataJSON();
				await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"apt-test"}' });
			});
			const form = await fillValid(page);
			await form.getByRole('button', { name: /book appointment/i }).click();

			await expect(form.getByRole('status')).toContainText(/received/i);
			await expect(form.locator('[data-form-result="saved"]')).toBeVisible();
			await expect(form.getByRole('alert')).toHaveCount(0);
			expect(saved).toMatchObject({ name: 'Jane Doe', email: 'jane@example.com', phone: '+880 1712345678', message: expect.stringContaining('Hello doctor') });
			// The form clears itself after a successful save.
			await expect(form.getByPlaceholder('Name')).toHaveValue('');
		});

		test('if the server cannot save it, the visitor still gets the email route', async ({ page }) => {
			await page.route('**/api/appointments', (route) =>
				route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"The server cannot store requests; use email instead."}' }),
			);
			const form = await fillValid(page);
			await form.getByRole('button', { name: /book appointment/i }).click();

			await expect(form.getByRole('status')).toContainText(/email app/i);
			await expect(form.locator('[data-form-result="email"]')).toBeVisible();
		});
	});
}
