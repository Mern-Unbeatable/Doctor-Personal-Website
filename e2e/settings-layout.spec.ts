import { expect, test, type Page } from '@playwright/test';
import { DOCTOR_PHONE as EMAIL, signInAs } from './sign-in';

/**
 * The Settings page is an account card on top, the clinic settings kept by the backend (one part at a time), then the social
 * links (still the website's own). Nothing is saved here, so no data is touched.
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function signIn(page: Page) {
	await signInAs(page, 'doctor');
	await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('settings page', () => {
	test('has an account card with the email, how long you stay signed in, and Log out', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		const card = page.locator('[data-account-card]');
		await expect(card).toBeVisible();
		await expect(card.locator('[data-account-email]')).toHaveText(EMAIL);
		await expect(card).toContainText('8 hours');
		await expect(card.getByRole('button', { name: 'Log out' })).toBeVisible();
	});

	test('Social links has two tabs, Contact page and Footer, one list at a time', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		await page.locator('[data-settings-section-tab="social"]').click();
		const contact = page.locator('[data-settings-tab="contactSocials"]');
		const footer = page.locator('[data-settings-tab="footerSocials"]');
		await expect(contact).toContainText('Contact page');
		await expect(footer).toContainText('Footer');
		await expect(contact).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('[data-settings-tab-panel="contactSocials"]')).toBeVisible();
		await expect(page.locator('[data-settings-tab-panel="footerSocials"]')).toBeHidden();
		await footer.click();
		await expect(footer).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('[data-settings-tab-panel="footerSocials"]')).toBeVisible();
		// two links sit side by side, and the other settings are hidden while this tab is open
		const boxes = await page.locator('[data-settings-tab-panel="footerSocials"] [data-item]').evaluateAll((items) => items.slice(0, 2).map((item) => item.getBoundingClientRect().top));
		expect(Math.abs(boxes[0]! - boxes[1]!)).toBeLessThan(2);
		await expect(page.locator('[data-settings-form]')).toBeHidden();
	});

	for (const width of WIDTHS) {
		test(`at ${width}px nothing scrolls sideways and the cards fit the screen`, async ({ page }) => {
			await signIn(page);
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/dashboard/settings');
			await expect(page.locator('[data-settings-part]').first()).toBeVisible();
			const result = await page.evaluate(() => ({
				sideways: document.documentElement.scrollWidth > innerWidth,
				outside: [...document.querySelectorAll('[data-settings-part], [data-account-card]')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).length,
			}));
			expect(result.sideways).toBe(false);
			expect(result.outside).toBe(0);
		});
	}
});
