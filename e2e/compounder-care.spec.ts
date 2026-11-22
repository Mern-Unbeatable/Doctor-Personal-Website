import { expect, test, type Page } from '@playwright/test';

/**
 * The compounder's day at the clinic: sign in, see the new-document count, read it on the Notifications page, open the
 * document from there, download it, and find a patient in the Offline or Online list. The compounder has no calls or
 * chat, and no Settings, Finance or Compounders page. The tests only read the saved data, so they can run in parallel.
 */
const DEMO_OTP = '123456';
const COMPOUNDER_NUMBER = '01771771916';
const DOCTOR_EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const DOCTOR_PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function compounderSignsIn(page: Page) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(COMPOUNDER_NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function openPage(page: Page, name: string, path: RegExp) {
	await page.locator('[data-dashboard-sidebar]').getByRole('link', { name, exact: true }).click();
	await expect(page).toHaveURL(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

const sidebarNames = async (page: Page) => (await page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]').allTextContents()).map((name) => name.trim().replace(/\d+$/, '').trim());

test.describe('the compounder menu', () => {
	test.beforeEach(async ({ page }) => {
		await compounderSignsIn(page);
	});

	test('Notifications sits right under Patient Care, and Settings, Finance and Compounders are not there', async ({ page }) => {
		const names = await sidebarNames(page);
		expect(names.indexOf('Notifications')).toBe(names.indexOf('Patient Care') + 1);
		for (const closed of ['Finance', 'Compounders', 'Settings']) expect(names).not.toContain(closed);
	});

	test('Notifications opens its own page and is highlighted in the menu', async ({ page }) => {
		await openPage(page, 'Notifications', /\/dashboard\/notifications$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Notifications');
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item][aria-current="page"]')).toContainText('Notifications');
		await expect(page.locator('[data-doctor-notifications]')).toBeVisible();
	});

	test('a notification opens its document on Patient Care, ready to read and download', async ({ page }) => {
		await openPage(page, 'Notifications', /\/dashboard\/notifications$/);
		const first = page.locator('[data-notification]', { hasText: 'Blood sugar report' });
		await first.locator('[data-notification-view]').click();
		await expect(page).toHaveURL(/\/dashboard\/patient-care\?doc=doc-sample-lab$/);
		await expect(page.locator('[data-doc-preview]')).toBeVisible();
		await expect(page.locator('[data-doc-preview-title]')).toHaveText('Blood sugar report');
		const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-doc-preview-download]').click()]);
		expect(download.suggestedFilename()).toBe('blood-sugar.pdf');
	});
});

test.describe('Patient Care for the compounder', () => {
	test.beforeEach(async ({ page }) => {
		await compounderSignsIn(page);
		await openPage(page, 'Patient Care', /\/dashboard\/patient-care$/);
	});

	test('has no Notifications or Communication tab, and no calls or chat', async ({ page }) => {
		await expect(page.locator('[data-care-tab]')).toHaveCount(0);
		await expect(page.locator('[data-call-panel]')).toHaveCount(0);
		await expect(page.locator('[data-document-row]')).not.toHaveCount(0);
	});

	test('every document has a Download button that gives the file', async ({ page }) => {
		const rows = page.locator('[data-document-row]');
		await expect(rows.first()).toBeVisible();
		const count = await rows.count();
		expect(count).toBeGreaterThanOrEqual(2);
		for (let index = 0; index < count; index += 1) {
			const button = rows.nth(index).locator('[data-doc-download]');
			await expect(button).toBeVisible();
			const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
			expect(download.suggestedFilename()).toMatch(/\.pdf$/);
			const stream = await download.createReadStream();
			const chunks: Buffer[] = [];
			for await (const chunk of stream) chunks.push(chunk as Buffer);
			expect(Buffer.concat(chunks).subarray(0, 5).toString()).toBe('%PDF-');
		}
	});

	test('the patients are split into Offline and Online, with a count on each card', async ({ page }) => {
		const counts = async () => ({
			all: Number(await page.locator('[data-care-filter="all"] [data-care-count]').textContent()),
			offline: Number(await page.locator('[data-care-filter="offline"] [data-care-count]').textContent()),
			online: Number(await page.locator('[data-care-filter="online"] [data-care-count]').textContent()),
		});
		const { all, offline, online } = await counts();
		expect(offline).toBeGreaterThan(0);
		expect(online).toBeGreaterThan(0);
		expect(offline + online).toBe(all);

		await page.locator('[data-care-filter="online"]').click();
		await expect(page.locator('[data-care-filter="online"]')).toHaveAttribute('aria-pressed', 'true');
		const shown = await page.locator('[data-care-patient]').count();
		expect(shown).toBe(Math.min(online, 6));
		for (const badge of await page.locator('[data-care-badge]').all()) await expect(badge).toHaveAttribute('data-care-badge', 'online');

		await page.locator('[data-care-filter="offline"]').click();
		for (const badge of await page.locator('[data-care-badge]').all()) await expect(badge).toHaveAttribute('data-care-badge', 'offline');
		await page.locator('[data-care-filter="all"]').click();
		await expect(page.locator('[data-care-patient]')).toHaveCount(Math.min(all, 6));
	});

	test('the list can be searched, shows more on request, and says so when nothing matches', async ({ page }) => {
		await page.locator('[data-care-search]').fill('stacy');
		await expect(page.locator('[data-care-patient]')).toHaveCount(1);
		await expect(page.locator('[data-care-patient]')).toContainText('Stacy Mitchell');
		await page.locator('[data-care-search]').fill('nobody at all');
		await expect(page.locator('[data-care-empty]')).toBeVisible();
		await page.locator('[data-care-search]').fill('');
		await expect(page.locator('[data-care-more]')).toBeVisible();
		await page.locator('[data-care-more]').click();
		await expect(page.locator('[data-care-patient]')).toHaveCount(7);
		await expect(page.locator('[data-care-more]')).toHaveCount(0);
	});

	test('a patient name opens the record', async ({ page }) => {
		await page.locator('[data-care-patient]').first().locator('a').click();
		await expect(page).toHaveURL(/\/dashboard\/patients\/.+/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Edit patient');
	});
});

test.describe('the doctor keeps the call and chat', () => {
	test('the doctor sees Documents and Communication tabs, no Notifications tab, and the same lists', async ({ page }) => {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', DOCTOR_EMAIL);
		await page.fill('input[name=password]', DOCTOR_PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await openPage(page, 'Patient Care', /\/dashboard\/patient-care$/);
		await expect(page.locator('[data-care-tab="documents"]')).toBeVisible();
		await expect(page.locator('[data-care-tab="communication"]')).toBeVisible();
		await expect(page.locator('[data-care-tab="notifications"]')).toHaveCount(0);
		await expect(page.locator('[data-care-patients]')).toBeVisible();
		await page.locator('[data-care-tab="communication"]').click();
		await expect(page.locator('[data-call-panel]')).toBeVisible();
		// Same screen as the patient dashboard: the call and the two ways to start it, no message box or call history.
		await expect(page.locator('[data-call-start="video"]')).toBeVisible();
		await expect(page.locator('[data-call-start="audio"]')).toBeVisible();
		await expect(page.locator('[data-chat-input]')).toHaveCount(0);
		await expect(page.locator('[data-call-history]')).toHaveCount(0);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: Patient Care and Notifications do not scroll sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await compounderSignsIn(page);
			for (const path of ['/dashboard/patient-care', '/dashboard/notifications']) {
				await page.goto(path);
				await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			}
		});
	}
});
