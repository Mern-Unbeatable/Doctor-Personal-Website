import { expect, test } from '@playwright/test';

/** The number box takes only the digits the chosen country's numbers have. */

test.describe('login: digits country by country', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/login');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	});

	test('Bangladesh takes 10 digits and no more, also when pasted or typed with letters', async ({ page }) => {
		const input = page.locator('[data-phone-input]');
		await input.fill('11111111111111111');
		await expect(input).toHaveValue('1111111111');
		await input.fill('17a1-1 22 33 44 55');
		await expect(input).toHaveValue('1711223344');
	});

	test('a 0 in front is allowed on top, because many people dial it', async ({ page }) => {
		const input = page.locator('[data-phone-input]');
		await input.fill('017112233449999');
		await expect(input).toHaveValue('01711223344');
	});

	test('each country has its own number of digits, and changing the country cuts the number to fit', async ({ page }) => {
		const input = page.locator('[data-phone-input]');
		const country = page.locator('[data-country-select]');
		for (const [dial, digits] of [['+91', 10], ['+971', 9], ['+65', 8], ['+60', 10], ['+44', 10]] as const) {
			await country.selectOption(dial);
			await input.fill('9'.repeat(14));
			await expect(input, dial).toHaveValue('9'.repeat(digits));
		}
		await country.selectOption('+880');
		await input.fill('1711223344');
		await country.selectOption('+65');
		await expect(input).toHaveValue('17112233');
	});

	test('a number with too few digits is refused with the message, a full one goes on', async ({ page }) => {
		const input = page.locator('[data-phone-input]');
		await input.fill('171122');
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('#login-phone-error')).toBeVisible();
		await input.fill('1712345678');
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-otp-input]').first()).toBeVisible();
	});
});

test('the booking form takes the same digits for the chosen country', async ({ page }) => {
	await page.goto('/contact');
	const form = page.locator('form[action^="mailto:"]');
	// The form is drawn when it comes into view.
	await form.scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
	const phone = form.locator('input[name="phone"]');
	await phone.fill('9'.repeat(15));
	await expect(phone).toHaveValue('9'.repeat(10));
	await form.locator('[data-phone-country]').selectOption('+971');
	await expect(phone).toHaveValue('9'.repeat(9));
});
