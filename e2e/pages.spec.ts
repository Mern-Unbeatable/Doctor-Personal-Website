import { expect, test } from '@playwright/test';

const PAGES = [
	{ path: '/about', heading: /^About$/i },
	{ path: '/blog', heading: /^Blog$/i },
	{ path: '/services', heading: /My Services/i },
	{ path: '/contact', heading: /Contact Me/i },
	{ path: '/book-appointment', heading: /Schedule a check-up/i },
	{ path: '/faq', heading: /Have Questions/i },
	{ path: '/case-study', heading: /Case Study/i },
	{ path: '/areas-of-expertise', heading: /Areas of Expertise/i },
	{ path: '/terms', heading: /Terms & Conditions/i },
	{ path: '/privacy', heading: /Privacy Policy/i },
] as const;

test.describe('Site pages', () => {
	for (const { path, heading } of PAGES) {
		test(`${path} loads with main heading and footer`, async ({ page }) => {
			const response = await page.goto(path);
			expect(response?.ok()).toBeTruthy();

			await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
			await expect(page.getByRole('contentinfo')).toBeVisible();
			await expect(page.getByRole('link', { name: 'Dr. Kamrul' }).first()).toBeVisible();
		});
	}
});
