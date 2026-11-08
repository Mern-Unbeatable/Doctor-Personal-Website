import { expect, test } from '@playwright/test';

test.describe('Home page', () => {
	test('loads the full home page from hero through footer', async ({ page }) => {
		await page.goto('/');

		await expect(page).toHaveTitle(/Dr\. Kamrul/);

		// Nav (hero embeds header; Layout navbar is off on home)
		await expect(page.getByRole('link', { name: 'Dr. Kamrul' }).first()).toBeVisible();
		await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();

		// Hero
		await expect(page.getByRole('heading', { name: /Meet Dr\. Kamrul/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /Book Appointment/i }).first()).toBeVisible();
		await expect(page.getByText('10k+')).toBeVisible();

		// Mid sections — scroll into view so full page is exercised
		const sections = [
			{ heading: /^About$/i },
			{ heading: /Why Choose Me/i },
			{ heading: /Areas of Expertise/i },
			{ heading: /My Services/i },
			{ heading: /Consultation Fees/i },
			{ heading: /Contact Info/i },
			{ heading: /^Case Study$/i },
			{ heading: /Any Question\?/i },
			{ heading: /My Patient/i },
			{ heading: /Read Articles/i },
			{ heading: /Get in touch with me/i },
			{ heading: /Let[’']s Connect/i },
		] as const;

		for (const { heading } of sections) {
			const el = page.getByRole('heading', { name: heading }).first();
			await el.scrollIntoViewIfNeeded();
			await expect(el).toBeVisible();
		}

		await expect(page.getByRole('contentinfo')).toBeVisible();
		await expect(page.getByPlaceholder(/Enter Your Email/i)).toBeVisible();

		// Full-page capture for UI review
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.screenshot({ path: 'e2e/artifacts/home-full.png', fullPage: true });
	});
});

test('home sections stay inside the centred page container on wide screens', async ({ page }) => {
	await page.setViewportSize({ width: 1900, height: 900 });
	await page.goto('/');
	for (const id of ['about', 'why-choose', 'expertise']) {
		const inner = page.locator(`#${id} > div`).first();
		await inner.scrollIntoViewIfNeeded();
		const box = await inner.boundingBox();
		expect(box, id).not.toBeNull();
		expect(box!.x, `${id} should have side margins`).toBeGreaterThan(100);
		expect(box!.width, `${id} should be capped`).toBeLessThanOrEqual(1440);
	}
});
