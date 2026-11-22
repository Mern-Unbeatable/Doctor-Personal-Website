import { expect, test, type Page } from '@playwright/test';

/**
 * The Settings page is laid out as an account card on top, then the same section picker as the About page (a dropdown,
 * Previous and Next) with one card per kind of setting shown at a time. Nothing is saved here, so the website data is not touched.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const SECTIONS = [
	['contact', 'Contact details'],
	['hours', 'Opening hours'],
	['timing', 'Appointment timing'],
	['online', 'Online video consultation'],
	['social', 'Social links'],
] as const;

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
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

	test('one card per kind of setting, each with a title and a short explanation', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?section=all');
		for (const [id, title] of SECTIONS) {
			const section = page.locator(`[data-settings-section="${id}"]`);
			await expect(section.locator('h2')).toHaveText(title);
			await expect(section.locator('[data-settings-section-hint]')).not.toHaveText('');
		}
		await expect(page.locator('[data-settings-section="contact"] [data-field][data-key="email"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="contact"] [data-field][data-key="phone"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="timing"] [data-field][data-key="schedule"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="online"] [data-field][data-key="online"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="social"] [data-field][data-key="contactSocials"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="social"] [data-field][data-key="footerSocials"]')).toBeAttached();
	});

	test('one section shows at a time, picked from the dropdown or with Previous and Next, and the address remembers it', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		await page.waitForSelector('[data-section-picker]');
		const select = page.locator('[data-section-select]');
		await expect(select.locator('option')).toHaveCount(SECTIONS.length + 1);
		await expect(page.locator('[data-settings-section="contact"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="online"]')).toBeHidden();
		await expect(page.locator('[data-section-prev]')).toBeDisabled();
		await select.selectOption('online');
		await expect(page.locator('[data-settings-section="online"]')).toBeVisible();
		await expect(page.locator('[data-settings-section="contact"]')).toBeHidden();
		await expect(page.locator('[data-section-count]')).toHaveText('Section 4 of 5');
		await expect(page).toHaveURL(/section=online/);
		await page.locator('[data-section-next]').click();
		await expect(page.locator('[data-settings-section="social"]')).toBeVisible();
		await expect(page.locator('[data-section-next]')).toBeDisabled();
		await page.reload();
		await expect(page.locator('[data-settings-section="social"]')).toBeVisible();
		await select.selectOption('all');
		for (const [id] of SECTIONS) await expect(page.locator(`[data-settings-section="${id}"]`)).toBeVisible();
	});

	test('Social links has two tabs, Contact page and Footer, one list at a time', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?section=social');
		await page.waitForSelector('[data-section-picker]');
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
		await expect(page.locator('[data-settings-tab-panel="contactSocials"]')).toBeHidden();
		await footer.press('ArrowLeft');
		await expect(contact).toHaveAttribute('aria-selected', 'true');
	});

	test('the Bangla tab keeps the same layout with only the Bangla sections', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?lang=bn');
		await expect(page.locator('[data-settings-section]')).toHaveCount(3);
		await expect(page.locator('[data-section-select] option')).toHaveCount(4);
		await expect(page.locator('[data-bangla-note]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Save Bangla version' })).toBeVisible();
	});

	for (const width of WIDTHS) {
		test(`at ${width}px nothing scrolls sideways and the cards fit the screen`, async ({ page }) => {
			await signIn(page);
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/dashboard/settings?section=all');
			const result = await page.evaluate(() => ({
				sideways: document.documentElement.scrollWidth > innerWidth,
				outside: [...document.querySelectorAll('[data-settings-section], [data-account-card]')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).length,
			}));
			expect(result.sideways).toBe(false);
			expect(result.outside).toBe(0);
		});
	}
});
