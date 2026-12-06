import { expect, test, type Page } from '@playwright/test';
import { signInWithNumber } from './sign-in';

/**
 * The login page (country code and mobile number) and what the doctor and the compounder see once signed in. The backend
 * checks the number and the code, so these tests sign in with a ready-made session (see sign-in.ts). The compounder list is
 * only read here; tests that change it are in dashboard-crud-compounders.spec.ts.
 */
const DOCTOR_NUMBER = '01680092066';
const COMPOUNDER_NUMBER = '01771771916';
const HEADER = { 'X-Requested-With': 'dashboard' };
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function openDashboard(page: Page, number: string) {
	await signInWithNumber(page, number);
	await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('the login page', () => {
	test('has the country code and the mobile number, and a way back to the website', async ({ page }) => {
		await page.goto('/login');
		await expect(page.locator('[data-country-select]')).toHaveValue('+880');
		await expect(page.locator('[data-phone-input]')).toBeVisible();
		await expect(page.locator('[data-login-form], [data-login-use-email]')).toHaveCount(0);
		await page.locator('[data-login-home]').click();
		await expect(page).toHaveURL(/localhost:4321\/$/);
	});

	test('signing out of the dashboard lands on this page, with a way back to the website', async ({ page }) => {
		await openDashboard(page, DOCTOR_NUMBER);
		await page.locator('[data-dashboard-sidebar] [data-logout]').click();
		await expect(page).toHaveURL(/\/login$/);
		await expect(page.locator('[data-phone-input]')).toBeVisible();
		await expect(page.locator('[data-login-home]')).toBeVisible();
	});
});

test.describe('who gets in', () => {
	test('the doctor number opens the doctor dashboard', async ({ page }) => {
		await openDashboard(page, DOCTOR_NUMBER);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-person]')).toHaveText('Dr. Thomas');
		for (const name of ['Finance', 'Compounders', 'Settings']) await expect(page.locator('[data-dashboard-sidebar]').getByRole('link', { name, exact: true })).toBeVisible();
	});

	test('the compounder number opens the same dashboard with the compounder name', async ({ page }) => {
		await openDashboard(page, COMPOUNDER_NUMBER);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-person]')).toHaveText('Compounder');
		await expect(page.locator('[data-dashboard-sidebar]')).toContainText('Compounder dashboard');
	});

	test('the dashboard pages and the old local sign-in addresses are closed to a visitor', async ({ request }) => {
		expect((await request.get('/dashboard/finance', { maxRedirects: 0 })).status()).toBe(303);
		// The website no longer checks numbers or codes itself: that is the backend's job.
		for (const gone of ['/api/auth/phone-login', '/api/auth/phone-check', '/api/auth/phone-signup']) expect((await request.post(gone, { data: {}, headers: HEADER })).status(), gone).toBe(404);
	});

	test('the old /staff address goes to the dashboard, which asks for a sign-in first', async ({ page }) => {
		await page.goto('/staff');
		await expect(page).toHaveURL(/\/login$/);
	});
});

test.describe('what the compounder can never open', () => {
	test.beforeEach(async ({ page }) => {
		await openDashboard(page, COMPOUNDER_NUMBER);
	});

	test('Compounders is not in the menu, even with every other area given', async ({ page }) => {
		const menu = page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]');
		const names = (await menu.allTextContents()).map((name) => name.trim().replace(/\d+$/, '').trim());
		expect(names).not.toContain('Compounders');
		for (const open of ['Dashboard', 'Appointments', 'Patients', 'Messages', 'Finance', 'Blog', 'FAQ', 'Fees', 'Chambers', 'Reviews', 'Settings']) expect(names).toContain(open);
	});

	test('their addresses show the no-access screen, whatever access was given', async ({ page }) => {
		for (const path of ['/dashboard/compounders']) {
			const response = await page.goto(path);
			expect(response?.status(), path).toBe(403);
			await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('You do not have access to this area');
		}
		await page.locator('[data-restricted-back]').click();
		await expect(page).toHaveURL(/\/dashboard$/);
	});

	test('the compounder list cannot be read or saved through the API', async ({ page }) => {
		expect((await page.request.get('/api/admin/compounders')).status()).toBe(403);
		expect((await page.request.put('/api/admin/compounders', { data: { compounders: [] }, headers: HEADER })).status()).toBe(403);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: the login page and the no-access page do not scroll sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/login');
			await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `login at ${width}px`).toBeLessThanOrEqual(0);
			await openDashboard(page, COMPOUNDER_NUMBER);
			await page.goto('/dashboard/compounders');
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no access at ${width}px`).toBeLessThanOrEqual(0);
		});
	}
});
