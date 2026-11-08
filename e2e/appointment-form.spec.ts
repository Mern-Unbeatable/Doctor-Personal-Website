import { expect, test } from '@playwright/test';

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
		});

		test('accepts a valid request and tells the user what happens next', async ({ page }) => {
			const form = page.locator('form[action^="mailto:"]');
			await form.getByPlaceholder('Name').fill('Jane Doe');
			await form.getByPlaceholder('Email').fill('jane@example.com');
			await form.locator('select[name="service"]').selectOption({ index: 1 });
			await form.getByPlaceholder('Message').fill('Hello doctor');
			await form.getByRole('button', { name: /book appointment/i }).click();

			await expect(form.getByRole('status')).toContainText(/email app/i);
			await expect(form.getByRole('alert')).toHaveCount(0);
		});
	});
}
