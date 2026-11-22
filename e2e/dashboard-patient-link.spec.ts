import { expect, test, type Page } from '@playwright/test';

/**
 * The doctor's dashboard and the patient dashboard share one set of sample data (kept in this browser), so what the
 * patient does must show on the doctor's side, and what the doctor does must show on the patient's side.
 */
const DEMO_OTP = '123456';
const PATIENT_NUMBER = '01680092067';
const DOCTOR_EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const DOCTOR_PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function patientSignsIn(page: Page) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(PATIENT_NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
}

async function doctorSignsIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', DOCTOR_EMAIL);
	await page.fill('input[name=password]', DOCTOR_PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function readyIslands(page: Page) {
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

test('a document the patient uploads reaches the doctor: notification, Patient Care list and download', async ({ page }) => {
	await patientSignsIn(page);
	await page.locator('[data-portal-nav="documents"]').click();
	await page.locator('[data-upload-input]').setInputFiles({ name: 'linked.png', mimeType: 'image/png', buffer: PNG });
	await page.locator('[data-upload-name]').fill('Linked flow scan');
	await page.locator('[data-upload-submit]').click();
	await expect(page.locator('[data-upload-success]')).toBeVisible();

	await doctorSignsIn(page);
	await page.goto('/dashboard/notifications');
	await readyIslands(page);
	const note = page.locator('[data-notification]', { hasText: 'Linked flow scan' });
	await expect(note).toBeVisible();
	await note.locator('[data-notification-view]').click();
	await expect(page).toHaveURL(/\/dashboard\/patient-care\?doc=/);
	await readyIslands(page);
	await expect(page.locator('[data-doc-preview-title]')).toHaveText('Linked flow scan');
	await expect(page.locator('[data-document-row]', { hasText: 'Linked flow scan' })).toBeVisible();
});

test('a call the doctor makes shows in the patient dashboard activity, named after the doctor', async ({ page }) => {
	await doctorSignsIn(page);
	await page.goto('/dashboard/patient-care');
	await readyIslands(page);
	await page.locator('[data-care-tab="communication"]').click();
	await page.locator('[data-call-start="audio"]').click();
	await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
	await page.locator('[data-call-end]').click();
	await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'ended');

	await page.context().clearCookies();
	await patientSignsIn(page);
	const activity = page.locator('[data-recent="activity"]');
	await expect(activity).toContainText('Audio call with Dr. Thomas');
	await expect(activity).not.toContainText('+880');
});
