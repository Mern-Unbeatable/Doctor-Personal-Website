import { expect, test, type Page } from '@playwright/test';

/** What a compounder is shown about their own access, and what an unregistered number is told. */
const DEMO_OTP = '123456';

async function signInAsStaff(page: Page, number: string) {
	await page.goto('/sign-in/staff');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await page.locator('[data-login-continue]').click();
}

test.describe('the compounder sees exactly what they can do', () => {
	test('the overview lists every area with the actions allowed in it', async ({ page }) => {
		await signInAsStaff(page, '01711000001');
		const rows = page.locator('[data-staff-access-row]');
		await expect(rows).toHaveCount(4);
		const blog = page.locator('[data-staff-access-row="blog"]');
		await expect(blog).toContainText('Blog Management');
		const actions = await blog.locator('[data-staff-access-action]').allTextContents();
		expect(actions.map((action) => action.trim())).toEqual(['View', 'Create', 'Edit']);
		await blog.locator('[data-staff-access-open]').click();
		await expect(page.locator('[data-staff-section="blog"]')).toBeVisible();
	});

	test('the sidebar shows the name of the compounder', async ({ page }) => {
		await signInAsStaff(page, '01711000001');
		await expect(page.locator('[data-portal-sidebar]')).toContainText('Nadia Rahman');
	});

	test('the Bangla overview names the areas and the actions in Bangla', async ({ page }) => {
		await page.goto('/bn/sign-in/staff');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01711000001');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await page.locator('[data-login-continue]').click();
		await expect(page.locator('[data-staff-access-row="blog"]')).toHaveText(/[ঀ-৿]/);
		await expect(page.locator('[data-staff-access-row="blog"] [data-staff-access-action]').first()).toHaveText(/[ঀ-৿]/);
	});
});

test.describe('a number that is not registered', () => {
	test('gets a clear screen that says what to do, with the numbers to try in the demonstration', async ({ page }) => {
		await signInAsStaff(page, '01999999999');
		const state = page.locator('[data-staff-state="unknown"]');
		await expect(state).toBeVisible();
		await expect(state.locator('[data-staff-demo-numbers]')).toContainText('+8801711000001');
	});

	test('the staff sign-in page tells you which numbers to try, the patient page does not', async ({ page }) => {
		await page.goto('/sign-in/staff');
		await expect(page.locator('[data-signin-demo-hint]')).toContainText('01711000001');
		await page.goto('/sign-in/patient');
		await expect(page.locator('[data-signin-demo-hint]')).toHaveCount(0);
	});
});
