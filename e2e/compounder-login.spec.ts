import { expect, test, type Page } from '@playwright/test';

/**
 * One login page for the doctor and the compounder: country code and mobile number, then the code. The numbers are the
 * ones set in the server settings (.env): the doctor 01680092066 and the compounder 01771771916. The compounder list
 * is only read here; tests that change it are in dashboard-crud-compounders.spec.ts.
 */
const DEMO_OTP = '123456';
const DOCTOR_NUMBER = '01680092066';
const COMPOUNDER_NUMBER = '01771771916';
const HEADER = { 'X-Requested-With': 'dashboard' };
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function phoneSignIn(page: Page, number: string, path = '/login') {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
}

async function openDashboard(page: Page, number: string, path = '/login') {
	await phoneSignIn(page, number, path);
	await page.locator('[data-login-continue]').click();
	await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('the login page', () => {
	test('has the country code and the mobile number, and a way back to the website', async ({ page }) => {
		await page.goto('/login');
		await expect(page.locator('[data-country-select]')).toHaveValue('+880');
		await expect(page.locator('[data-phone-input]')).toBeVisible();
		await expect(page.locator('[data-login-form]')).toBeHidden();
		await page.locator('[data-login-home]').click();
		await expect(page).toHaveURL(/localhost:4321\/$/);
	});

	test('email and password is one click away, and phone is one click back', async ({ page }) => {
		await page.goto('/login');
		await page.locator('[data-login-use-email]').click();
		await expect(page).toHaveURL(/\/login\?method=email$/);
		await expect(page.locator('input[name=email]')).toBeVisible();
		await expect(page.locator('[data-login-phone]')).toHaveCount(0);
		await page.locator('[data-login-use-phone]').click();
		await expect(page.locator('[data-phone-input]')).toBeVisible();
	});

	test('a wrong password on the email page stays on the email page', async ({ page }) => {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', 'admin@gmail.com');
		await page.fill('input[name=password]', 'not-the-password');
		await page.click('[data-login-submit]');
		await expect(page.locator('[data-login-error]')).toBeVisible();
		await expect(page.locator('input[name=email]')).toBeVisible();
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

	test('the staff sign-in page and the doctor sign-in page work the same way', async ({ page }) => {
		await openDashboard(page, COMPOUNDER_NUMBER, '/sign-in/staff');
		await page.context().clearCookies();
		await openDashboard(page, DOCTOR_NUMBER, '/sign-in/doctor');
	});

	test('a number nobody owns is told so, and does not get in', async ({ page }) => {
		await phoneSignIn(page, '01999999999');
		await expect(page.locator('[data-otp-server-error]')).toContainText('not registered');
		await expect(page.locator('[data-login-continue]')).toHaveCount(0);
		expect((await page.request.get('/dashboard', { maxRedirects: 0 })).status()).toBe(303);
	});

	test('in Bangla the refusal is Bangla', async ({ page }) => {
		await phoneSignIn(page, '01999999999', '/bn/sign-in/staff');
		await expect(page.locator('[data-otp-server-error]')).toHaveText(/[ঀ-৿]/);
	});

	test('the sign-in request itself is checked: dashboard header, code and number', async ({ request }) => {
		expect((await request.post('/api/auth/phone-login', { data: { phone: '+8801680092066', code: DEMO_OTP } })).status()).toBe(400);
		expect((await request.post('/api/auth/phone-login', { data: { phone: '+8801680092066', code: '000000' }, headers: HEADER })).status()).toBe(400);
		expect((await request.post('/api/auth/phone-login', { data: { phone: '+8801999999999', code: DEMO_OTP }, headers: HEADER })).status()).toBe(403);
		expect((await request.get('/dashboard/finance', { maxRedirects: 0 })).status()).toBe(303);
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

	test('Finance, Compounders and Settings are not in the menu', async ({ page }) => {
		const menu = page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]');
		const names = (await menu.allTextContents()).map((name) => name.trim());
		for (const closed of ['Finance', 'Compounders', 'Settings']) expect(names).not.toContain(closed);
		for (const open of ['Dashboard', 'Appointments', 'Patients', 'Blog', 'FAQ', 'Fees', 'Chambers', 'Reviews']) expect(names).toContain(open);
	});

	test('their addresses show the no-access screen, whatever access was given', async ({ page }) => {
		for (const path of ['/dashboard/finance', '/dashboard/compounders', '/dashboard/settings']) {
			const response = await page.goto(path);
			expect(response?.status(), path).toBe(403);
			await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('You do not have access to this area');
		}
		await page.locator('[data-restricted-back]').click();
		await expect(page).toHaveURL(/\/dashboard$/);
	});

	test('the clinic settings and the compounder list cannot be read or saved through the API', async ({ page }) => {
		expect((await page.request.put('/api/admin/clinic', { data: {}, headers: HEADER })).status()).toBe(403);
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
			await page.goto('/dashboard/finance');
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no access at ${width}px`).toBeLessThanOrEqual(0);
		});
	}
});
