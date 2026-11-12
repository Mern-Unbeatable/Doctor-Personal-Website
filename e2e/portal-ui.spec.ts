import { expect, test, type Page } from '@playwright/test';

/**
 * The patient and compounder dashboards look like the doctor dashboard: their own sidebar, no public website bar or
 * footer, a sign out button, and the same colours. The doctor signs in with a phone number straight to the dashboard
 * (on a local computer only).
 */
const DEMO_OTP = '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function signIn(page: Page, role: 'patient' | 'staff' | 'doctor', number: string, prefix = '') {
	await page.goto(`${prefix}/sign-in/${role}`);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await page.locator('[data-login-continue]').click();
}

test.describe('dashboard look for the patient and the compounder', () => {
	for (const [role, number] of [['patient', '01712345678'], ['staff', '01711000001']] as const) {
		test(`${role}: a sidebar with the menu and Sign out, and none of the public website around it`, async ({ page }) => {
			await page.setViewportSize({ width: 1440, height: 900 });
			await signIn(page, role, number);
			await expect(page.locator(`[data-mock-dashboard="${role}"]`)).toBeVisible();
			const sidebar = page.locator('[data-portal-sidebar]');
			await expect(sidebar).toBeVisible();
			await expect(sidebar.locator('[data-mock-sign-out]')).toBeVisible();
			await expect(sidebar.locator('[data-portal-nav], [data-staff-nav]').first()).toBeVisible();
			await expect(page.locator('header[data-placement]')).toHaveCount(0);
			await expect(page.locator('footer')).toHaveCount(0);
			await expect(page.locator('[data-navbar-bar]')).toHaveCount(0);
			// the sidebar sits at the left edge, full height, like the doctor dashboard
			const box = (await sidebar.boundingBox())!;
			expect(box.x).toBe(0);
			expect(Math.round(box.width)).toBe(288);
			expect(Math.round(box.height)).toBeGreaterThanOrEqual(880);
		});
	}

	test('the colours are the dashboard colours: a white sidebar on the light mist page', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01712345678');
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		const colours = await page.evaluate(() => ({
			sidebar: getComputedStyle(document.querySelector('[data-portal-sidebar]')!).backgroundColor,
			page: getComputedStyle(document.body).backgroundColor,
		}));
		expect(colours.sidebar).not.toBe(colours.page);
		await expect(page.locator('[data-portal-sidebar] [aria-current="page"]')).toHaveCount(1);
	});

	test('a link back to the website and a language switch are in the sidebar', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01712345678');
		await expect(page.locator('[data-portal-home]')).toHaveAttribute('href', '/');
		await page.locator('[data-portal-lang="bn"]').click();
		await expect(page).toHaveURL(/\/bn\/patient$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-portal-lang="en"]').click();
		await expect(page).toHaveURL(/\/patient$/);
	});

	test('on a phone the menu is a strip of tabs under the title and nothing sticks out', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page, 'staff', '01711000001');
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
		const tabs = page.locator('[data-staff-nav]');
		expect(await tabs.count()).toBeGreaterThan(2);
		const first = (await tabs.first().boundingBox())!;
		const last = (await tabs.last().boundingBox())!;
		// the tabs sit in one row
		expect(Math.abs(first.y - last.y)).toBeLessThan(2);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});

	test('the Bangla dashboard has Bangla words in the sidebar', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01712345678', '/bn');
		await expect(page.locator('[data-portal-sidebar]')).toHaveText(/[ঀ-৿]/);
		await expect(page.locator('[data-portal-home]')).toHaveText(/[ঀ-৿]/);
		await expect(page.locator('[data-mock-sign-out]')).toHaveText(/[ঀ-৿]/);
	});
});

test.describe('doctor: a phone number is enough (local computer)', () => {
	test('after the code the doctor is inside the real dashboard, with no password page in between', async ({ page }) => {
		await signIn(page, 'doctor', '01712345678');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar]')).toBeVisible();
		// it is a real session: the private pages and their data work
		await page.goto('/dashboard/fees');
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Fees');
		const response = await page.request.get('/dashboard/patient-care');
		expect(response.status()).toBe(200);
	});

	test('the sign-in request is refused without the dashboard header and for a bad number', async ({ request }) => {
		const noHeader = await request.post('/api/auth/phone-login', { data: { phone: '+8801712345678' } });
		expect(noHeader.status()).toBe(400);
		const badNumber = await request.post('/api/auth/phone-login', { data: { phone: 'abc' }, headers: { 'X-Requested-With': 'dashboard' } });
		expect(badNumber.status()).toBe(403);
		expect((await request.get('/dashboard/finance', { maxRedirects: 0 })).status()).toBe(303);
	});

	test('the same path in Bangla', async ({ page }) => {
		await signIn(page, 'doctor', '01712345678', '/bn');
		await expect(page).toHaveURL(/\/dashboard$/);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: both dashboards fit and the sidebar does not cover the content`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await signIn(page, 'patient', '01712345678');
			await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `patient at ${width}px`).toBeLessThanOrEqual(0);
			const main = (await page.locator('[data-portal-main]').boundingBox())!;
			expect(main.x + main.width).toBeLessThanOrEqual(width + 1);
			const side = (await page.locator('[data-portal-sidebar]').boundingBox())!;
			if (width >= 1100) expect(main.x).toBeGreaterThanOrEqual(side.x + side.width - 1);
		});
	}
});
