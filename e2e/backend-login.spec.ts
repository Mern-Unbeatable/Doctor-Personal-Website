import { expect, test, type Page } from '@playwright/test';

// Talks to the real separate backend (BACKEND_API_URL in .env, with its demonstration numbers and code), so it only runs when asked:
//   BACKEND_E2E=1 npx playwright test backend-login   (with a dev server started with BACKEND_API_URL set)
test.skip(!process.env.BACKEND_E2E, 'needs the real backend');

async function signIn(page: Page, number: string, code: string) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	const boxes = page.locator('[data-otp-input]');
	for (let i = 0; i < 6; i++) await boxes.nth(i).fill(code[i]!);
	await page.locator('[data-otp-verify]').click();
}

test('doctor: cookies are httpOnly, no token is in the browser, the backend is never called from the page', async ({ page, context }) => {
	const urls: string[] = [];
	page.on('request', (r) => urls.push(r.url()));
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	const cookies = await context.cookies();
	const backendCookie = cookies.find((c) => c.name === 'doctor_backend_token');
	expect(backendCookie?.httpOnly).toBe(true);
	expect(backendCookie?.sameSite).toBe('Lax');
	expect(cookies.find((c) => c.name.includes('session') || c.httpOnly && c.name !== 'doctor_backend_token')).toBeTruthy();
	expect(await page.evaluate(() => document.cookie)).not.toContain('doctor_backend_token');
	expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage)))).not.toContain(backendCookie!.value);
	expect(urls.filter((url) => url.includes('doctor-api'))).toEqual([]);
});

test('the profile comes through this site, and the proxy refuses what it should', async ({ page }) => {
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	const own = await page.evaluate(async () => (await fetch('/api/backend/auth/profile')).json());
	expect(own.role).toBe('DOCTOR');
	const other = await page.evaluate(async () => (await fetch('/api/backend/admin/users')).status);
	expect(other).toBe(404);
	const noHeader = await page.evaluate(async () => (await fetch('/api/backend/auth/profile', { method: 'PATCH', body: '{}' })).status);
	expect(noHeader).toBe(400);
});

test('without signing in the proxy gives nothing', async ({ request }) => {
	expect((await request.get('/api/backend/auth/profile')).status()).toBe(401);
	expect((await request.post('/api/auth/backend-login', { data: { phone: '01712345678', otp: '111111' } })).status()).toBe(400);
});

test('compounder and patient sign in', async ({ page }) => {
	await signIn(page, '01722222222', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
});
test('patient sign in', async ({ page }) => {
	await signIn(page, '01733333333', '111111');
	await expect(page).toHaveURL(/\/patient$/, { timeout: 15000 });
});

test('a wrong code is refused and sets no cookie', async ({ page, context }) => {
	await signIn(page, '01712345678', '000000');
	await expect(page.getByRole('alert')).toContainText('not correct', { timeout: 15000 });
	expect((await context.cookies()).filter((c) => c.name === 'doctor_backend_token')).toEqual([]);
});

test('logout clears the cookies, and the dashboard is closed again', async ({ page, context }) => {
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	await page.locator('[data-logout]:visible').first().click();
	await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
	expect((await context.cookies()).filter((c) => c.name === 'doctor_backend_token')).toEqual([]);
	await page.goto('/dashboard');
	await expect(page).toHaveURL(/\/login/);
});
