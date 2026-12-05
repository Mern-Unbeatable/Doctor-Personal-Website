import { expect, test } from '@playwright/test';

test.describe('Navigation & footer links', () => {
	test('primary nav links reach their pages', async ({ page }) => {
		const primaryNav = () => page.getByRole('navigation', { name: 'Primary' });

		await page.goto('/about');
		await expect(primaryNav()).toBeVisible();
		await primaryNav().getByRole('link', { name: 'Home' }).click();
		await expect(page).toHaveURL('/');

		await page.goto('/about');
		await primaryNav().getByRole('link', { name: 'Blog' }).click();
		await expect(page).toHaveURL(/\/blog\/?$/);

		await page.goto('/about');
		await primaryNav().getByRole('link', { name: 'Services' }).click();
		await expect(page).toHaveURL(/\/services\/?$/);

		await page.goto('/about');
		await page.getByRole('banner').getByRole('link', { name: 'Contact Me' }).click();
		await expect(page).toHaveURL(/\/contact\/?$/);
	});

	test('footer Explore, Quick Links, and Legal all resolve', async ({ page }) => {
		await page.goto('/');

		const footer = page.getByRole('contentinfo');
		await footer.scrollIntoViewIfNeeded();

		const links = [
			{ name: 'Case Studies', url: /\/case-study\/?$/ },
			{ name: 'Blog & Insights', url: /\/blog\/?$/ },
			{ name: 'Areas of Expertise', url: /\/areas-of-expertise\/?$/ },
			{ name: 'FAQs', url: /\/faq\/?$/ },
			{ name: 'Service', url: /\/services\/?$/ },
			{ name: 'Contact Me', url: /\/contact\/?$/ },
			{ name: 'Book Appointment', url: /\/book-appointment\/?$/ },
			{ name: 'Pricing', url: /\/#fees$/ },
			{ name: 'Terms & Conditions', url: /\/terms\/?$/ },
			{ name: 'Privacy Policy', url: /\/privacy\/?$/ },
		] as const;

		for (const { name, url } of links) {
			await page.goto('/');
			await footer.scrollIntoViewIfNeeded();
			await footer.getByRole('link', { name, exact: true }).click();
			await expect(page).toHaveURL(url);
		}
	});

	test('home CTAs open real destinations', async ({ page }) => {
		await page.goto('/');

		await page.getByRole('link', { name: /Book Appointment/i }).first().click();
		await expect(page).toHaveURL(/\/book-appointment\/?$/);

		await page.goto('/');
		await page.getByRole('link', { name: 'Get Started' }).first().click();
		// A package button leads to the booking page with its kind and package chosen.
		await expect(page).toHaveURL(/\/book-appointment\?type=offline&plan=basic$/);

		await page.goto('/');
		const faq = page.getByRole('region', { name: /Any Question/i });
		await faq.scrollIntoViewIfNeeded();
		await faq.getByRole('link', { name: 'See More' }).click();
		await expect(page).toHaveURL(/\/faq\/?$/);
	});
});
