import { expect, test, type Page } from '@playwright/test';

/**
 * The compounder dashboard: what the doctor has switched on in Compounders shows up here, and nothing else.
 * Sample compounders: Nadia (active, 01711000001) and Imran (inactive, 01811000002).
 */
const DEMO_OTP = '123456';
const NADIA = '01711000001';
const IMRAN = '01811000002';
const STRANGER = '01999999999';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

async function signInAsStaff(page: Page, number: string, path = '/sign-in/staff') {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await page.locator('[data-login-continue]').click();
}

async function doctorSignIn(page: Page) {
	await page.goto('/login');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

/** The doctor opens a compounder's permissions. */
async function openPermissions(page: Page, name: string) {
	await page.goto('/dashboard/compounders');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-compounder-row]', { hasText: name }).locator('[data-compounder-open]').click();
}

const nav = (page: Page, id: string) => page.locator(`[data-staff-nav="${id}"]`);
const modules = async (page: Page) => {
	// the dashboard is drawn in the browser, so wait for it
	await page.locator('[data-mock-dashboard="staff"]').waitFor();
	return page.locator('[data-staff-nav]:not([data-staff-nav="overview"])').evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.staffNav));
};

test.describe('who is let in', () => {
	test('an active compounder sees the dashboard with only the areas the doctor gave', async ({ page }) => {
		await signInAsStaff(page, NADIA);
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
		await expect(nav(page, 'overview')).toHaveAttribute('aria-current', 'page');
		expect(await modules(page)).toEqual(['appointments', 'patients', 'blog', 'faq']);
		await expect(page.locator('[data-staff-overview]')).toContainText('4');
	});

	test('a number the doctor did not add is told so, and gets no dashboard', async ({ page }) => {
		await signInAsStaff(page, STRANGER);
		await expect(page.locator('[data-staff-state="unknown"]')).toBeVisible();
		await expect(page.locator('[data-mock-dashboard="staff"]')).toHaveCount(0);
		await page.locator('[data-mock-sign-out]').click();
		await expect(page).toHaveURL(/\/sign-in\/staff$/);
	});

	test('a compounder the doctor switched off is told so', async ({ page }) => {
		await signInAsStaff(page, IMRAN);
		await expect(page.locator('[data-staff-state="inactive"]')).toBeVisible();
		await expect(page.locator('[data-staff-nav]')).toHaveCount(0);
	});
});

test.describe('the areas and the actions', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsStaff(page, NADIA);
	});

	test('an area shows its items; create and edit are there for Nadia, delete and publish are not', async ({ page }) => {
		await nav(page, 'blog').click();
		await expect(page.locator('[data-staff-section="blog"]')).toBeVisible();
		expect(await page.locator('[data-ws-item]').count()).toBeGreaterThan(2);
		await expect(page.locator('[data-ws-action="create"]')).toBeVisible();
		await expect(page.locator('[data-ws-item-action="edit"]').first()).toBeVisible();
		await expect(page.locator('[data-ws-item-action="delete"]')).toHaveCount(0);
		await expect(page.locator('[data-ws-item-action="publish"]')).toHaveCount(0);
		await expect(page.locator('[data-ws-can]')).toContainText('Create');
		await expect(page.locator('[data-ws-can]')).not.toContainText('Publish');
	});

	test('a new item is added at the top as a draft, and an item can be renamed', async ({ page }) => {
		await nav(page, 'blog').click();
		const before = await page.locator('[data-ws-item]').count();
		await page.locator('[data-ws-action="create"]').click();
		await page.locator('[data-ws-input]').fill('Winter health tips');
		await page.locator('[data-ws-save]').click();
		await expect(page.locator('[data-ws-item]')).toHaveCount(before + 1);
		await expect(page.locator('[data-ws-item]').first()).toContainText('Winter health tips');
		await expect(page.locator('[data-ws-item]').first()).toContainText('Draft');

		await page.locator('[data-ws-item]').first().locator('[data-ws-item-action="edit"]').click();
		await page.locator('[data-ws-input]').fill('Winter tips');
		await page.locator('[data-ws-save]').click();
		await expect(page.locator('[data-ws-item]').first()).toContainText('Winter tips');
	});

	test('an area with viewing only has no buttons and says so', async ({ page }) => {
		await nav(page, 'patients').click();
		await expect(page.locator('[data-ws-item]')).not.toHaveCount(0);
		await expect(page.locator('[data-ws-action], [data-ws-item-action]')).toHaveCount(0);
		await expect(page.locator('[data-ws-viewonly]')).toBeVisible();
	});

	test('an address for an area that was not given shows a restricted screen, not the area', async ({ page }) => {
		await page.goto('/staff#packages');
		await expect(page.locator('[data-staff-restricted]')).toBeVisible();
		await expect(page.locator('[data-staff-section="packages"]')).toHaveCount(0);
		await page.locator('[data-staff-restricted] [data-staff-back]').click();
		await expect(page.locator('[data-staff-overview]')).toBeVisible();
	});
});

test.describe('what the doctor changes shows here', () => {
	test('giving Package Management to Nadia adds it to her menu, taking Blog away removes it and its address', async ({ page }) => {
		await doctorSignIn(page);
		await openPermissions(page, 'Nadia');
		await page.locator('[data-compounder-profile] [data-permission-module="packages"]').check();
		await page.locator('[data-compounder-profile] [data-permission-module="blog"]').uncheck();

		await signInAsStaff(page, NADIA);
		expect(await modules(page)).toEqual(['appointments', 'patients', 'faq', 'packages']);
		await page.goto('/staff#blog');
		await expect(page.locator('[data-staff-restricted]')).toBeVisible();
		await nav(page, 'packages').click();
		await expect(page.locator('[data-staff-section="packages"]')).toBeVisible();
	});

	test('giving Publish and Delete adds those buttons; switching the account off closes the dashboard', async ({ page }) => {
		await doctorSignIn(page);
		await openPermissions(page, 'Nadia');
		await page.locator('[data-compounder-profile] [data-permission="blog:publish"]').check();
		await page.locator('[data-compounder-profile] [data-permission="blog:delete"]').check();

		await signInAsStaff(page, NADIA);
		await nav(page, 'blog').click();
		const before = await page.locator('[data-ws-item]').count();
		await expect(page.locator('[data-ws-item-action="publish"]').first()).toBeVisible();
		await page.locator('[data-ws-item]').first().locator('[data-ws-item-action="delete"]').click();
		await expect(page.locator('[data-ws-item]')).toHaveCount(before - 1);

		await openPermissions(page, 'Nadia');
		await page.locator('[data-compounder-profile] [data-compounder-active]').click();
		await page.goto('/staff');
		await expect(page.locator('[data-staff-state="inactive"]')).toBeVisible();
	});

	test('switching Imran on lets him in', async ({ page }) => {
		await doctorSignIn(page);
		await openPermissions(page, 'Imran');
		await page.locator('[data-compounder-profile] [data-compounder-active]').click();
		await signInAsStaff(page, IMRAN);
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
		expect(await modules(page)).toEqual(['appointments']);
	});
});

test.describe('Bangla', () => {
	test('the dashboard, the menu and the buttons are Bangla', async ({ page }) => {
		await signInAsStaff(page, NADIA, '/bn/sign-in/staff');
		await expect(page).toHaveURL(/\/bn\/staff$/);
		await expect(page.locator('[data-portal-title]')).toHaveText(/[ঀ-৿]/);
		await expect(nav(page, 'overview')).toHaveText(/[ঀ-৿]/);
		await expect(nav(page, 'blog')).toHaveText(/[ঀ-৿]/);
		await nav(page, 'blog').click();
		await expect(page.locator('[data-ws-action="create"]')).toHaveText(/[ঀ-৿]/);
		await page.goto('/bn/staff#packages');
		await expect(page.locator('[data-staff-restricted]')).toHaveText(/[ঀ-৿]/);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: the overview, an area and the restricted screen fit`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await signInAsStaff(page, NADIA);
			const check = async (label: string) => {
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${label} at ${width}px`).toBeLessThanOrEqual(0);
			};
			await check('overview');
			await nav(page, 'blog').click();
			await check('blog');
			await page.goto('/staff#packages');
			await check('restricted');
		});
	}
});
