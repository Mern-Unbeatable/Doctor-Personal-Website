import { expect, test, type Page } from '@playwright/test';
import { fillRich } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { signInAs } from './sign-in';

/**
 * Creates, edits and deletes real content through the dashboard and checks it on the public
 * website. Every test cleans up after itself; data files that did not exist before the run
 * are removed at the end so the repository is left exactly as it was found.
 */


const dataDir = path.join(process.cwd(), 'data');
const uploadDir = path.join(process.cwd(), 'public', 'assets', 'uploads');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);
const uploadsBefore = new Set(existsSync(uploadDir) ? readdirSync(uploadDir) : []);

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (existsSync(dataDir)) {
		for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
	}
	if (existsSync(uploadDir)) {
		for (const file of readdirSync(uploadDir)) if (!uploadsBefore.has(file)) rmSync(path.join(uploadDir, file), { force: true });
	}
});

async function signIn(page: Page) {
	await signInAs(page, 'doctor');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const UNIQUE = `E2E ${Date.now().toString(36)}`;

test.describe('delete confirmation', () => {
	test('pressing Escape closes the delete dialog without deleting', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies');
		const count = await page.locator('[data-record-row]').count();
		await page.locator('[data-record-row] [data-delete]').first().click();
		await expect(page.locator('[data-confirm-dialog]')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-confirm-dialog]')).toBeHidden();
		await expect(page.locator('[data-record-row]')).toHaveCount(count);
	});
});

test.describe('booking form to dashboard', () => {
	test('a website booking is saved and shows up as a pending appointment, then can be confirmed and deleted', async ({ page }) => {
		const patient = `${UNIQUE} Visitor`;
		await page.goto('/book-appointment');
		const form = page.locator('form').filter({ has: page.locator('select[name=service]') }).first();
		await form.scrollIntoViewIfNeeded();
		// The form is a client-side island: wait until it has hydrated before typing.
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await form.getByPlaceholder('Name').fill(patient);
		await form.getByPlaceholder('Email').fill('visitor@example.com');
		await form.locator('select[name=service]').selectOption({ index: 1 });
		await form.getByPlaceholder('Message').fill('Persistent cough');
		await form.locator('input[name=phone]').fill('01712345678');
		// the booking steps: a chamber, a date and a time
		await form.locator('[data-booking-chamber]').selectOption({ index: 1 });
		await form.locator('[data-booking-open]').click();
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await form.locator('[data-booking-confirm]').click();
		await form.locator('button[type=submit]').click();
		await expect(page.locator('[data-form-result="saved"]').first()).toContainText('received');

		await signIn(page);
		await page.goto('/dashboard/appointments');
		const row = page.locator('[data-record-row]', { hasText: patient });
		await expect(row).toHaveCount(1);
		await expect(row.locator('[data-status-badge="pending"]')).toBeVisible();

		await row.locator('[data-edit]').click();
		// the doctor can read what the visitor chose in the note
		const note = await page.locator('[data-field][data-key="note"] [data-input]').inputValue();
		expect(note).toContain('Consultation: Offline');
		expect(note).toContain('Chamber: Popular Clinic');
		expect(note).toContain('Fee: ৳800');
		expect(note).toContain('Phone: +880 1712345678');
		expect(note).toContain('Persistent cough');
		await page.locator('[data-field][data-key="status"] [data-input]').selectOption('confirmed');
		await page.locator('[data-field][data-key="date"] [data-input]').fill('2030-01-15');
		await page.locator('[data-field][data-key="time"] [data-input]').fill('14:30');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/appointments$/);
		const updated = page.locator('[data-record-row]', { hasText: patient });
		await expect(updated.locator('[data-status-badge="confirmed"]')).toBeVisible();
		await expect(updated).toContainText('2:30 PM');

		await updated.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: patient })).toHaveCount(0);
	});

	test('a spam bot that fills the hidden field is ignored', async ({ request }) => {
		const response = await request.post('/api/appointments', {
			data: { name: 'Bot', email: 'bot@example.com', date: '', service: 'x', message: 'spam', website: 'http://spam.example' },
		});
		expect(response.status()).toBe(200);
	});
});

test.describe('photo upload', () => {
	test('an uploaded photo is saved as a WebP and shown in the preview', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies/new');
		const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#36565f' } }).png().toBuffer();
		const image = page.locator('[data-en-panel] [data-field][data-key="image"]').first();
		await image.locator('[data-image-file]').setInputFiles({ name: 'tiny photo.png', mimeType: 'image/png', buffer: png });
		await expect(image.locator('[data-image-src]')).toHaveValue(/^\/assets\/uploads\/tiny-photo-[a-z0-9]+\.webp$/);
		await expect(image.locator('[data-image-preview]')).toBeVisible();
	});

	test('a file that is not an image is refused', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies/new');
		const image = page.locator('[data-en-panel] [data-field][data-key="image"]').first();
		const before = await image.locator('[data-image-src]').inputValue();
		await image.locator('[data-image-file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
		await expect(page.locator('[data-toast="error"]')).toContainText('not an image');
		await expect(image.locator('[data-image-src]')).toHaveValue(before);
	});
});

test.describe('sidebar', () => {
	test('collapse shrinks it to icons, is remembered after a reload, and expands again', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		const sidebar = page.locator('[data-dashboard-sidebar]');
		const open = (await sidebar.boundingBox())!.width;
		await page.locator('[data-dashboard-sidebar] [data-sidebar-toggle]').click();
		await expect(page.locator('html')).toHaveAttribute('data-sidebar', 'collapsed');
		await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeLessThan(open / 2);
		await expect(sidebar.getByText('Appointments', { exact: true })).toBeHidden();
		await expect(sidebar.locator('[data-dashboard-nav-item][title="Appointments"]')).toBeVisible();

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('data-sidebar', 'collapsed');

		await page.locator('[data-dashboard-sidebar] [data-sidebar-toggle]').click();
		await expect(page.locator('html')).toHaveAttribute('data-sidebar', 'open');
		await expect(sidebar.getByText('Appointments', { exact: true })).toBeVisible();
	});
});

test.describe('chambers, fees and order: dashboard to the website', () => {
	async function openBookingForm(page: Page, path = '/book-appointment') {
		await page.goto(path);
		const form = page.locator('form').filter({ has: page.locator('[data-booking-fields]') });
		await form.scrollIntoViewIfNeeded();
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		return form;
	}

	test('changing a chamber fee shows in the booking form and on the chamber card, and is restored', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/chambers');
		await expect(page.locator('[data-record-row]')).toHaveCount(2);
		await page.locator('[data-record-row]', { hasText: 'Popular Clinic' }).locator('[data-edit]').click();
		const fee = page.locator('[data-field][data-key="offlineFee"] [data-input]');
		const original = await fee.inputValue();
		await fee.fill('৳99');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);

		await page.goto('/about');
		await expect(page.locator('[data-chamber-card="popular-clinic"] [data-chamber-fee]')).toHaveText('৳99');
		const form = await openBookingForm(page);
		await form.locator('[data-booking-chamber]').selectOption('popular-clinic');
		await expect(form.locator('[data-booking-fee]')).toContainText('৳99');

		await page.goto('/dashboard/chambers');
		await page.locator('[data-record-row]', { hasText: 'Popular Clinic' }).locator('[data-edit]').click();
		await page.locator('[data-field][data-key="offlineFee"] [data-input]').fill(original);
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
	});

	test('closing a chamber on a day removes that weekday from the booking dates', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/chambers/popular-clinic');
		const monday = page.locator('[data-field][data-key="days"] [data-field][data-key="monday"] [data-input]');
		await expect(monday).toBeChecked();
		await monday.uncheck();
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);

		const form = await openBookingForm(page);
		await form.locator('[data-booking-chamber]').selectOption('popular-clinic');
		const values = await form.locator('[data-booking-date] option:not([value=""])').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
		expect(values.length).toBeGreaterThan(5);
		for (const value of values) expect(new Date(`${value}T00:00:00Z`).getUTCDay(), value).not.toBe(1);

		await page.goto('/dashboard/chambers/popular-clinic');
		await page.locator('[data-field][data-key="days"] [data-field][data-key="monday"] [data-input]').check();
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
	});

	test('a chamber open on no day is refused with a message', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/chambers/city-care');
		for (const day of ['saturday', 'sunday']) await page.locator(`[data-field][data-key="days"] [data-field][data-key="${day}"] [data-input]`).uncheck();
		await page.click('[data-save]');
		await expect(page.locator('[data-field][data-key="days"] > [data-error]')).toContainText('at least one day');
		await expect(page).toHaveURL(/\/dashboard\/chambers\/city-care$/);
	});

});
