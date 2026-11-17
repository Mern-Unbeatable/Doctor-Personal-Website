import { expect, test, type Page } from '@playwright/test';

/** Fills the form with a valid request. The save endpoint is mocked, so no real appointment is created. */
async function fillValid(page: Page) {
	const form = page.locator('form[action^="mailto:"]');
	await form.getByPlaceholder('Name').fill('Jane Doe');
	await form.getByPlaceholder('Email').fill('jane@example.com');
	await form.locator('input[name="phone"]').fill('+880 1712-345678');
	await form.locator('select[name="service"]').selectOption({ index: 1 });
	await form.getByPlaceholder('Message').fill('Hello doctor');
	// the booking page also needs a chamber, a date and a time
	if (await form.locator('[data-booking-fields]').count()) {
		await form.locator('[data-booking-chamber]').selectOption({ index: 1 });
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
	}
	return form;
}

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
			expect(saved).toMatchObject({ name: 'Jane Doe', email: 'jane@example.com', phone: '+880 1712-345678', message: expect.stringContaining('Hello doctor') });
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
