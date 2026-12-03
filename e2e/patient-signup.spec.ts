import { expect, test, type Page } from '@playwright/test';

/** A new patient signs up with a name, a mobile number and the code. A number that is already registered goes to the login. */

// A fresh Bangladesh number for every run, so the test never meets the number of an earlier run.
const freshNumber = (): string => `17${String(Date.now()).slice(-8)}`;

async function open(page: Page, path = '/signup') {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

async function fill(page: Page, name: string, number: string) {
	await page.locator('[data-signup-name]').fill(name);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-signup-terms]').check();
}

async function enterCode(page: Page, code = '123456') {
	const boxes = page.locator('[data-otp-input]');
	for (let index = 0; index < code.length; index += 1) await boxes.nth(index).fill(code[index]!);
}

test.describe('sign-up page', () => {
	test('is reached from the login page and has a way back to it', async ({ page }) => {
		await open(page, '/login');
		await page.locator('[data-login-signup]').click();
		await expect(page).toHaveURL(/\/signup$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create your account');
		await expect(page.locator('[data-signup-login-link]')).toHaveAttribute('href', '/login');
	});

	test('says what is missing and goes no further', async ({ page }) => {
		await open(page);
		await page.locator('[data-signup-submit]').click();
		await expect(page.locator('[data-signup-name-error]')).toBeVisible();
		await expect(page.locator('#signup-phone-error')).toBeVisible();
		await expect(page.locator('[data-signup-terms-error]')).toBeVisible();
		await expect(page.locator('[data-otp-input]')).toHaveCount(0);
		await page.locator('[data-signup-name]').fill('Rahim 99');
		await page.locator('[data-signup-submit]').click();
		await expect(page.locator('[data-signup-name-error]')).toContainText('letters');
	});

	test('takes only the digits of the country, like the login', async ({ page }) => {
		await open(page);
		await page.locator('[data-phone-input]').fill('9'.repeat(15));
		await expect(page.locator('[data-phone-input]')).toHaveValue('9'.repeat(10));
	});

	for (const [who, number] of [['the demonstration patient', '3333333333'], ['the doctor', '1111111111'], ['a compounder', '2222222222']] as const) {
		test(`a number that is already registered (${who}) is sent to the login`, async ({ page }) => {
			await open(page);
			await fill(page, 'Some Person', number);
			await page.locator('[data-signup-submit]').click();
			await expect(page.locator('[data-signup-exists]')).toBeVisible();
			await expect(page.locator('[data-otp-input]')).toHaveCount(0);
			await page.locator('[data-signup-go-login]').click();
			await expect(page).toHaveURL(/\/login$/);
		});
	}

	test('a wrong code is refused and nothing is created', async ({ page }) => {
		const number = freshNumber();
		await open(page);
		await fill(page, 'Nadia Rahman', number);
		await page.locator('[data-signup-submit]').click();
		await enterCode(page, '000000');
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-otp-error]')).toBeVisible();
		await expect(page).toHaveURL(/\/signup$/);
		// The number still is not registered: the login refuses it and points to sign-up.
		await open(page, '/login');
		await page.locator('[data-phone-input]').fill(number);
		await page.locator('[data-phone-submit]').click();
		await enterCode(page);
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-otp-server-error]')).toContainText('not registered');
		await expect(page.locator('[data-login-signup-link]')).toBeVisible();
	});

	test('a new patient signs up, lands on their own dashboard, then logs in and cannot sign up twice', async ({ page }) => {
		const number = freshNumber();
		await open(page);
		await fill(page, 'Nadia Rahman', number);
		await page.locator('[data-signup-submit]').click();
		await expect(page.locator('[data-otp-number]')).toContainText(number);
		await enterCode(page);
		await page.locator('[data-otp-verify]').click();
		await page.waitForURL(/\/patient/);
		await expect(page.locator('[data-mobile-bar-name]')).toHaveText('Nadia Rahman');
		// Their own dashboard: none of the demonstration patient's chat or documents.
		await page.goto('/patient#documents');
		await expect(page.locator('[data-portal-section="documents"]')).toBeAttached();
		await expect(page.locator('[data-portal-section]').getByText('Prescription, October visit')).toHaveCount(0);

		// Signing up again with the same number: the server says it exists and the page sends them to log in.
		await page.evaluate(() => sessionStorage.clear());
		await open(page);
		await fill(page, 'Nadia Rahman', number);
		await page.locator('[data-signup-submit]').click();
		await expect(page.locator('[data-signup-exists]')).toBeVisible();

		// The same number now simply logs in.
		await open(page, '/login');
		await page.locator('[data-phone-input]').fill(number);
		await page.locator('[data-phone-submit]').click();
		await enterCode(page);
		await page.locator('[data-otp-verify]').click();
		await page.waitForURL(/\/patient/);
	});

	test('the doctor sees the new patient in the Patients list', async ({ page, request }) => {
		const number = freshNumber();
		await open(page);
		await fill(page, 'Karim Uddin', number);
		await page.locator('[data-signup-submit]').click();
		await enterCode(page);
		await page.locator('[data-otp-verify]').click();
		await page.waitForURL(/\/patient/);
		await page.context().clearCookies();
		await page.goto('/login?method=email');
		await page.locator('input[name="email"]').fill('admin@gmail.com');
		await page.locator('input[name="password"]').fill('123456');
		await page.locator('[data-login-submit]').click();
		await page.goto('/dashboard/patients');
		await expect(page.getByText('Karim Uddin').first()).toBeVisible();
		void request;
	});

	test('is in Bangla with ?lang=bn', async ({ page }) => {
		await open(page, '/signup?lang=bn');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('অ্যাকাউন্ট খুলুন');
		await expect(page.locator('[data-signup-submit]')).toHaveText('চালিয়ে যান');
		await page.locator('[data-signup-submit]').click();
		await expect(page.locator('[data-signup-name-error]')).toContainText('পূর্ণ নাম');
	});
});
