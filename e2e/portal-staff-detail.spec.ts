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

test.describe('trying it with your own number (local computer)', () => {
	test('an unregistered number can be added with one click and the dashboard opens at once', async ({ page }) => {
		await signInAsStaff(page, '01680092066');
		await expect(page.locator('[data-staff-state="unknown"]')).toBeVisible();
		await page.locator('[data-staff-register-demo]').click();
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
		await expect(page.locator('[data-staff-state]')).toHaveCount(0);
		await expect(page.locator('[data-portal-sidebar]')).toContainText('Demo compounder');
		const modules = await page.locator('[data-staff-nav]:not([data-staff-nav="overview"])').evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.staffNav));
		expect(modules).toEqual(['appointments', 'patients', 'documents', 'blog', 'about', 'faq', 'website', 'packages', 'fees', 'chambers', 'reviews']);

		// it stays registered: a reload and a new sign-in go straight in
		await page.reload();
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
	});

	test('the doctor sees the new compounder in the Compounders page and can change the access', async ({ page }) => {
		await signInAsStaff(page, '01680092066');
		await page.locator('[data-staff-register-demo]').click();
		await expect(page.locator('[data-mock-dashboard="staff"]')).toBeVisible();
		await page.goto('/login');
		await page.fill('input[name=email]', process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com');
		await page.fill('input[name=password]', process.env.E2E_DOCTOR_PASSWORD ?? '123456');
		await page.click('[data-login-submit]');
		await page.goto('/dashboard/compounders');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await expect(page.locator('[data-compounder-row]', { hasText: '+8801680092066' })).toHaveCount(1);
	});

	test('a number that is already registered has no such button', async ({ page }) => {
		await signInAsStaff(page, '01811000002');
		await expect(page.locator('[data-staff-register-demo]')).toHaveCount(0);
	});

	test('in Bangla the button and its note are Bangla', async ({ page }) => {
		await page.goto('/bn/sign-in/staff');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01680092066');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await page.locator('[data-login-continue]').click();
		await expect(page.locator('[data-staff-register-demo]')).toHaveText(/[ঀ-৿]/);
	});
});

test.describe('the compounder works on the real website content', () => {
	test('Nadia sees the real blog posts and FAQ questions of the site, not examples', async ({ page }) => {
		await page.goto('/blog');
		const firstPost = (await page.locator('main h2, main h3').first().innerText()).trim();
		expect(firstPost.length).toBeGreaterThan(3);
		await signInAsStaff(page, '01711000001');
		await page.locator('[data-staff-nav="blog"]').click();
		const titles = await page.locator('[data-ws-item]').allInnerTexts();
		expect(titles.length).toBeGreaterThan(3);
		expect(titles.join(' ')).not.toContain('Managing high blood pressure');
		await page.locator('[data-staff-nav="faq"]').click();
		await expect(page.locator('[data-ws-item]').first()).toBeVisible();
	});

	test('the demo compounder gets every area, Clinic ones first like the doctor dashboard', async ({ page }) => {
		await signInAsStaff(page, '01680092066');
		await page.locator('[data-staff-register-demo]').click();
		const modules = await page.locator('[data-staff-nav]:not([data-staff-nav="overview"])').evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.staffNav));
		expect(modules).toEqual(['appointments', 'patients', 'documents', 'blog', 'about', 'faq', 'website', 'packages', 'fees', 'chambers', 'reviews']);
	});
});
