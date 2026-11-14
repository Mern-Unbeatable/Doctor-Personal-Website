import { expect, test, type Page } from '@playwright/test';

/**
 * Login from the public navbar: choose a role, enter a phone number, enter the one-time code (a mock for now), and
 * land on that role's dashboard. The patient sign-in is a demonstration; the doctor and compounder sign-in is real (see compounder-login.spec.ts).
 */
const DEMO_OTP = '123456';
const BD_NUMBER = '01680092067';

/** The sign-in steps are an interactive island: wait until it is ready before using it. */
async function hydrated(page: Page) {
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

async function openLoginMenu(page: Page) {
	await page.locator('[data-login-trigger]:visible').first().click();
}

async function fillOtp(page: Page, code: string) {
	for (const [index, digit] of [...code].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
}

async function signInAs(page: Page, role: 'patient' | 'staff', number = BD_NUMBER) {
	await page.goto(`/sign-in/${role}`);
	await hydrated(page);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	await fillOtp(page, DEMO_OTP);
	await page.locator('[data-otp-verify]').click();
}

test.describe('login button and role choice', () => {
	test('the navbar has a Login button with the three roles', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/');
		await openLoginMenu(page);
		for (const role of ['doctor', 'patient', 'staff']) await expect(page.locator(`[data-login-menu] [data-login-role="${role}"]`)).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-login-menu]')).toBeHidden();
	});

	test('each role opens its own sign-in page', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		for (const role of ['doctor', 'patient', 'staff']) {
			await page.goto('/about');
			await openLoginMenu(page);
			await page.locator(`[data-login-menu] [data-login-role="${role}"]`).click();
			await expect(page).toHaveURL(new RegExp(`/sign-in/${role}$`));
			await expect(page.locator('[data-phone-input]')).toBeVisible();
		}
	});

	test('on a phone the roles are in the menu card', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await page.goto('/');
		await page.locator('[data-mobile-nav-toggle]').click();
		await expect(page.locator('[data-mobile-nav-panel] [data-login-role="patient"]')).toBeVisible();
		await page.locator('[data-mobile-nav-panel] [data-login-role="patient"]').click();
		await expect(page).toHaveURL(/\/sign-in\/patient$/);
	});

	test('an unknown role is not a sign-in page', async ({ page }) => {
		const response = await page.goto('/sign-in/admin');
		expect(response?.status()).toBe(404);
	});
});

test.describe('phone number and code', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/sign-in/patient');
		await hydrated(page);
	});

	test('Bangladesh (+880) is selected and can be changed', async ({ page }) => {
		await expect(page.locator('[data-country-select]')).toHaveValue('+880');
		await page.locator('[data-country-select]').selectOption('+91');
		await expect(page.locator('[data-country-select]')).toHaveValue('+91');
	});

	test('an empty or wrong phone number shows an error and does not continue', async ({ page }) => {
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-phone-error]')).toBeVisible();
		await page.locator('[data-phone-input]').fill('12345');
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-phone-error]')).toBeVisible();
		await expect(page.locator('[data-otp-input]')).toHaveCount(0);
	});

	test('a valid number moves to the code screen, which shows the number and can go back', async ({ page }) => {
		await page.locator('[data-phone-input]').fill(BD_NUMBER);
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-otp-input]')).toHaveCount(6);
		await expect(page.locator('[data-otp-number]')).toContainText('1680092067');
		await page.locator('[data-otp-edit-number]').click();
		await expect(page.locator('[data-phone-input]')).toBeVisible();
	});

	test('a wrong code shows an error; the right one signs in', async ({ page }) => {
		await page.locator('[data-phone-input]').fill(BD_NUMBER);
		await page.locator('[data-phone-submit]').click();
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-otp-error]')).toBeVisible();
		await fillOtp(page, '000000');
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-otp-error]')).toBeVisible();
		await fillOtp(page, DEMO_OTP);
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-login-success]')).toBeVisible();
	});

	test('typing moves to the next box, and a pasted code fills all of them', async ({ page }) => {
		await page.locator('[data-phone-input]').fill(BD_NUMBER);
		await page.locator('[data-phone-submit]').click();
		await page.locator('[data-otp-input]').first().pressSequentially('12');
		await expect(page.locator('[data-otp-input]').nth(2)).toBeFocused();
		await page.locator('[data-otp-input]').first().focus();
		await page.evaluate(() => {
			const data = new DataTransfer();
			data.setData('text', '654321');
			document.querySelector('[data-otp-input]')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
		});
		await expect(page.locator('[data-otp-input]').nth(5)).toHaveValue('1');
	});

	test('Resend is locked for a few seconds after the code is sent', async ({ page }) => {
		await page.locator('[data-phone-input]').fill(BD_NUMBER);
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-otp-resend]')).toBeDisabled();
	});
});

test.describe('after signing in', () => {
	test('a patient lands on the patient dashboard and can sign out', async ({ page }) => {
		await signInAs(page, 'patient');
		await page.locator('[data-login-continue]').click();
		await expect(page).toHaveURL(/\/patient$/);
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-mock-sign-out]').click();
		await expect(page).toHaveURL(/\/sign-in\/patient$/);
	});

	test('the compounder lands on the dashboard, with only what the doctor gave', async ({ page }) => {
		// 01771771916 is the compounder set in the server settings (.env)
		await signInAs(page, 'staff', '01771771916');
		await page.locator('[data-login-continue]').click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-person]')).toHaveText('Compounder');
	});

	test('the doctor goes straight into the dashboard with the phone number alone', async ({ page }) => {
		await page.goto('/sign-in/doctor');
		await hydrated(page);
		await page.locator('[data-phone-input]').fill('01680092066');
		await page.locator('[data-phone-submit]').click();
		await fillOtp(page, DEMO_OTP);
		await page.locator('[data-otp-verify]').click();
		await page.locator('[data-login-continue]').click();
		await expect(page).toHaveURL(/\/dashboard$/);
	});

	test('the patient and compounder dashboards need a sign-in', async ({ page }) => {
		await page.goto('/patient');
		await expect(page).toHaveURL(/\/sign-in\/patient$/);
		await page.goto('/staff');
		await expect(page).toHaveURL(/\/login$/);
	});
});

test.describe('Bangla', () => {
	test('the login menu, the sign-in page and the success screen are Bangla', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/bn');
		await expect(page.locator('[data-login-trigger]:visible').first()).toHaveText(/লগইন/);
		await openLoginMenu(page);
		await page.locator('[data-login-menu] [data-login-role="patient"]').click();
		await expect(page).toHaveURL(/\/bn\/sign-in\/patient$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('main h1')).toHaveText(/[ঀ-৿]/);
		await hydrated(page);
		await page.locator('[data-phone-submit]').click();
		await expect(page.locator('[data-phone-error]')).toHaveText(/[ঀ-৿]/);
		await page.locator('[data-phone-input]').fill(BD_NUMBER);
		await page.locator('[data-phone-submit]').click();
		await fillOtp(page, DEMO_OTP);
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-login-success]')).toHaveText(/[ঀ-৿]/);
		await page.locator('[data-login-continue]').click();
		await expect(page).toHaveURL(/\/bn\/patient$/);
	});
});

test.describe('fits every screen', () => {
	for (const width of [1440, 1024, 768, 425, 375, 320]) {
		test(`${width}px: the navbar and the sign-in pages do not scroll sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			for (const path of ['/', '/bn', '/sign-in/patient', '/bn/sign-in/staff', '/sign-in']) {
				await page.goto(path);
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			}
		});
	}
});
