import { expect, test } from '@playwright/test';

test.describe('Home page', () => {
	test('shows hero composition, navbar, and footer', async ({ page }) => {
		await page.goto('/');

		await expect(page).toHaveTitle(/Doctor Personal Website/);
		await expect(page.getByRole('banner')).toBeVisible();
		await expect(page.getByRole('heading', { name: /Meet Dr\. Thomas/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /Book Appointment/i })).toBeVisible();
		await expect(page.getByText('10k+')).toBeVisible();
		await expect(page.getByRole('heading', { name: /^About$/i })).toBeVisible();
		await expect(page.getByText(/Internal Medicine/i)).toBeVisible();
		await expect(page.getByRole('link', { name: /More About Me/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /Why Choose Me/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /Patient-Focused Care/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /Areas of Expertise/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /See More/i })).toBeVisible();
		await expect(page.getByText(/Hypertension Management/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /My Services/i })).toBeVisible();
		await expect(page.getByText(/General Medicine Consultation/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /Consultation Fees/i })).toBeVisible();
		await expect(page.getByText(/Standard Care Plan/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /Contact Info/i })).toBeVisible();
		await expect(page.getByRole('button', { name: /Book Appointment/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: /^Case Study$/i })).toBeVisible();
		await expect(page.getByText(/Comprehensive Diabetes Management/i)).toBeVisible();
		await expect(page.getByRole('heading', { name: /Any Question\?/i })).toBeVisible();
		await expect(page.getByText(/Do I need an appointment before visiting/i)).toBeVisible();
		await expect(page.getByRole('heading', { name: /My Patient/i })).toBeVisible();
		await expect(page.getByText(/Michael R\./i)).toBeVisible();
		await expect(page.getByRole('heading', { name: /Read Articles/i })).toBeVisible();
		await expect(page.getByText(/Early Signs and Prevention/i)).toBeVisible();
		await expect(page.getByRole('heading', { name: /Get in touch with me/i })).toBeVisible();
		await expect(page.getByPlaceholder(/Phone Number/i)).toBeVisible();
		await expect(page.getByRole('contentinfo')).toBeVisible();
		await expect(page.getByRole('heading', { name: /Let's Connect/i })).toBeVisible();
		await expect(page.getByPlaceholder(/Enter Your Email/i)).toBeVisible();
	});
});

