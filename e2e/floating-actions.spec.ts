import { expect, test, type Page } from '@playwright/test';

/**
 * Public site: WhatsApp in the bottom right corner with back to top above it.
 * Doctor dashboard: a chat button in the same corner that opens the assistant (the doctor only).
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

async function doctorSignsIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const chatReady = (page: Page) =>
	page.waitForFunction(() => {
		const panel = document.querySelector('[data-assistant-panel]');
		return !!panel && !panel.closest('astro-island[ssr]');
	});

test.describe('public site', () => {
	test('WhatsApp messages the doctor, in the page language, and there is no chat', async ({ page }) => {
		await page.goto('/');
		const whatsapp = page.locator('[data-fab-whatsapp]');
		await expect(whatsapp).toBeVisible();
		await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/8801680092066\?text=Hello/);
		await expect(whatsapp).toHaveAttribute('target', '_blank');
		await expect(page.locator('[data-assistant-launcher], [data-assistant-panel]')).toHaveCount(0);

		await page.goto('/bn');
		await expect(page.locator('[data-fab-whatsapp]')).toHaveAttribute('aria-label', 'হোয়াটসঅ্যাপে কথা বলুন');
	});

	for (const width of WIDTHS) {
		test(`${width}px: WhatsApp and back to top sit in the corner, one above the other`, async ({ page }) => {
			await page.setViewportSize({ width, height: 760 });
			await page.goto('/');
			await page.evaluate(() => window.scrollTo(0, 1500));
			const top = page.locator('[data-back-to-top]');
			await expect(top).toHaveAttribute('data-visible', 'true');
			await page.waitForTimeout(350);
			const a = (await top.boundingBox())!;
			const b = (await page.locator('[data-fab-whatsapp]').boundingBox())!;
			expect(a.y + a.height).toBeLessThan(b.y);
			expect(Math.abs(a.x + a.width / 2 - (b.x + b.width / 2))).toBeLessThan(1);
			expect(b.x + b.width).toBeLessThanOrEqual(width);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
		});
	}
});

test.describe('doctor dashboard', () => {
	test('the chat button opens the assistant, which answers with links', async ({ page }) => {
		await page.route('**/api/admin/chat', (route) => route.fulfill({ json: { reply: 'Basic Consultation is $70. Book at /book-appointment.' } }));
		await doctorSignsIn(page);
		await chatReady(page);
		await page.locator('[data-assistant-launcher]').click();
		await expect(page.locator('[data-assistant-panel]')).toBeVisible();
		await expect(page.locator('[data-assistant-input]')).toBeFocused();

		await page.locator('[data-assistant-input]').fill('Fees?');
		await page.keyboard.press('Enter');
		await expect(page.locator('[data-assistant-user]')).toHaveText('Fees?');
		const link = page.locator('[data-assistant-assistant] a');
		await expect(link).toHaveText('Book an appointment');
		await expect(link).toHaveAttribute('href', '/book-appointment');

		// The same button closes it, and Escape does too.
		await page.locator('[data-assistant-launcher]').click();
		await expect(page.locator('[data-assistant-panel]')).toBeHidden();
		await page.locator('[data-assistant-launcher]').click();
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-assistant-panel]')).toBeHidden();

		// The chat is still there on another dashboard page.
		await page.goto('/dashboard/patients');
		await chatReady(page);
		await page.locator('[data-assistant-launcher]').click();
		await expect(page.locator('[data-assistant-user]')).toHaveText('Fees?');
	});

	test('without the API key the chat says how to switch it on', async ({ page }) => {
		test.skip(!!process.env.ANTHROPIC_API_KEY, 'the key is set here, so the real assistant answers');
		await doctorSignsIn(page);
		await chatReady(page);
		await page.locator('[data-assistant-launcher]').click();
		await page.locator('[data-assistant-suggestion]').first().click();
		await expect(page.locator('[data-assistant-error]')).toContainText('ANTHROPIC_API_KEY');
	});

	test('the welcome and the suggestions speak to the doctor', async ({ page }) => {
		await doctorSignsIn(page);
		await chatReady(page);
		await page.locator('[data-assistant-launcher]').click();
		await expect(page.locator('[data-assistant-panel]')).toContainText('Hello Dr. Thomas');
		await expect(page.locator('[data-assistant-suggestion]').first()).toHaveText(/Draft a new FAQ answer/);
	});

	test("a form's floating Cancel / Save bar rides above the chat button", async ({ page }) => {
		await doctorSignsIn(page);
		for (const width of WIDTHS) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/dashboard/appointments/new');
			await expect(page.locator('[data-form-actions]')).toHaveAttribute('data-stuck', '');
			const bar = (await page.locator('[data-form-actions-inner]').boundingBox())!;
			const chat = (await page.locator('[data-assistant-launcher]').boundingBox())!;
			expect(bar.y + bar.height, `${width}px`).toBeLessThanOrEqual(chat.y - 8);
		}
	});

	test('the last thing on a long page can be scrolled clear of the chat button', async ({ page }) => {
		await doctorSignsIn(page);
		for (const width of [1440, 1024, 768, 375]) {
			await page.setViewportSize({ width, height: 760 });
			await page.goto('/dashboard/about');
			await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
			await page.waitForTimeout(200);
			const save = (await page.locator('[data-dashboard-main] button[type=submit]').last().boundingBox())!;
			const chat = (await page.locator('[data-assistant-launcher]').boundingBox())!;
			expect(save.y + save.height, `${width}px`).toBeLessThan(chat.y);
		}
	});

	test('a compounder has no chat button and cannot use the chat API', async ({ page }) => {
		await page.goto('/login');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01771771916');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...'123456'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-assistant-launcher], [data-assistant-panel]')).toHaveCount(0);
		const status = await page.evaluate(async () => (await fetch('/api/admin/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'site-chat' }, body: '{"messages":[{"role":"user","content":"hi"}]}' })).status);
		expect(status).toBe(403);
	});

	test('the chat API needs the doctor signed in, and the chat window', async ({ page, request }) => {
		expect((await request.post('/api/admin/chat', { data: { messages: [{ role: 'user', content: 'hi' }] } })).status()).toBe(401);
		await doctorSignsIn(page);
		const status = await page.evaluate(async () => (await fetch('/api/admin/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"messages":[{"role":"user","content":"hi"}]}' })).status);
		expect(status).toBe(400);
	});

	for (const width of WIDTHS) {
		test(`${width}px: the chat fits the screen`, async ({ page }) => {
			await page.setViewportSize({ width, height: 760 });
			await page.route('**/api/admin/chat', (route) => route.fulfill({ json: { reply: 'Hello' } }));
			await doctorSignsIn(page);
			await chatReady(page);
			const button = (await page.locator('[data-assistant-launcher]').boundingBox())!;
			expect(button.x + button.width).toBeLessThanOrEqual(width);
			await page.locator('[data-assistant-launcher]').click();
			const panel = (await page.locator('[data-assistant-panel]').boundingBox())!;
			expect(panel.x).toBeGreaterThanOrEqual(0);
			expect(panel.x + panel.width).toBeLessThanOrEqual(width + 0.5);
			expect(panel.y).toBeGreaterThanOrEqual(0);
		});
	}
});
