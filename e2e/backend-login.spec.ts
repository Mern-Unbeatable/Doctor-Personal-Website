import { expect, test, type Page } from '@playwright/test';

// Talks to the real separate backend (BACKEND_API_URL in .env, with its demonstration numbers and code), so it only runs when asked.
// Start a dev server with BACKEND_API_URL set (any port: in development the browser reaches the backend through the dev server), then:
//   BACKEND_E2E=1 npx playwright test backend-login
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

/** The backend's token, as kept in this website's cookie (null when there is none). */
const keptToken = (page: Page) =>
	page.evaluate(() => {
		const piece = document.cookie.split('; ').find((item) => item.startsWith('doctor-backend-session='));
		return piece ? (JSON.parse(decodeURIComponent(piece.slice(piece.indexOf('=') + 1))).state?.token ?? null) : null;
	});

test('doctor: the browser signs in to the backend itself, and the dashboard opens', async ({ page, context }) => {
	const calls: string[] = [];
	page.on('request', (r) => { if (/doctor-api|__backend/.test(r.url())) calls.push(`${r.method()} ${new URL(r.url()).pathname}`); });
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	expect(calls.some((call) => call.startsWith('POST') && call.endsWith('/api/auth/login'))).toBe(true);
	// The token is kept in a cookie of this website: site-only (SameSite=Strict), not in localStorage or sessionStorage.
	expect(await keptToken(page)).toBeTruthy();
	const kept = (await context.cookies()).find((c) => c.name === 'doctor-backend-session');
	expect(kept?.sameSite).toBe('Strict');
	expect(kept?.path).toBe('/');
	expect(kept?.expires).toBeGreaterThan(Date.now() / 1000);
	expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage)))).not.toContain('doctor-backend-session');
	// The dashboard's own session cookie is the httpOnly one.
	expect((await context.cookies()).find((c) => c.name === 'dr_session')?.httpOnly).toBe(true);
});

test('the backend profile is read with the token', async ({ page }) => {
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	const role = await page.evaluate(async () => {
		const piece = document.cookie.split('; ').find((item) => item.startsWith('doctor-backend-session='))!;
		const token = JSON.parse(decodeURIComponent(piece.slice(piece.indexOf('=') + 1))).state.token;
		const base = (document.querySelector('form[action="/logout"]') as HTMLElement).dataset.backendUrl;
		return (await (await fetch(`${base}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` } })).json()).role;
	});
	expect(role).toBe('DOCTOR');
});

test('a token the backend does not know opens nothing here', async ({ request }) => {
	const response = await request.post('/api/auth/backend-session', { data: { token: 'not-a-real-token' }, headers: { 'X-Requested-With': 'dashboard' } });
	expect(response.status()).toBe(401);
});

test('compounder signs in', async ({ page }) => {
	await signIn(page, '01722222222', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
});

test('patient signs in and lands on the patient dashboard', async ({ page }) => {
	await signIn(page, '01733333333', '111111');
	await expect(page).toHaveURL(/\/patient$/, { timeout: 15000 });
	expect(await keptToken(page)).toBeTruthy();
});

test('a wrong code is refused and keeps no token', async ({ page }) => {
	await signIn(page, '01712345678', '000000');
	await expect(page.getByRole('alert')).toContainText('not correct', { timeout: 15000 });
	expect(await keptToken(page)).toBeNull();
});

test('logout ends the token and closes the dashboard', async ({ page }) => {
	await signIn(page, '01712345678', '111111');
	await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
	await page.locator('[data-logout]:visible').first().click();
	await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
	expect(await keptToken(page)).toBeNull();
	await page.goto('/dashboard');
	await expect(page).toHaveURL(/\/login/);
});
