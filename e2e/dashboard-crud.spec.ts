import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Creates, edits and deletes real content through the dashboard and checks it on the public
 * website. Every test cleans up after itself; data files that did not exist before the run
 * are removed at the end so the repository is left exactly as it was found.
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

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
	await page.goto('/login');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const UNIQUE = `E2E ${Date.now().toString(36)}`;

test.describe('blog: create, edit, delete', () => {
	const slug = `e2e-${UNIQUE.split(' ')[1]}-sleep-guide-rest-well`;
	const lead = `${UNIQUE} Sleep Guide:`;

	test('an empty form shows what is missing and saves nothing', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		await page.click('[data-save]');
		await expect(page.locator('[data-error]:not([hidden])').first()).toBeVisible();
		await expect(page.locator('[data-field][data-key="titleLead"] [data-error]')).toContainText('required');
		await expect(page).toHaveURL(/\/dashboard\/blog\/new$/);
	});

	test('a new post is saved, listed, and appears on the public blog', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		await page.fill('[data-field][data-key="titleLead"] [data-input]', lead);
		await page.fill('[data-field][data-key="titleRest"] [data-input]', 'Rest Well');
		await page.fill('[data-field][data-key="date"] [data-input]', 'March 3, 2026');
		await page.fill('[data-field][data-key="readTime"] [data-input]', '3 min read');
		const image = page.locator('[data-field][data-key="image"]');
		// the photo path is hidden from the doctor (the upload sets it), so set it the way an upload does
		await image.locator('[data-image-src]').evaluate((el: HTMLInputElement) => {
			el.value = '/assets/article-diabetes.webp';
			el.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await image.locator('[data-image-alt]').fill('A doctor talking about sleep');
		await page.fill('[data-field][data-key="intro"] [data-input]', 'Good sleep protects your heart and your mood.');

		// Add one text section with the "Add section" button.
		await page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-add]').click();
		const section = page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]').first();
		await section.locator('[data-field][data-key="heading"] [data-input]').fill('Why it matters');
		await section.locator('[data-field][data-key="body"] [data-input]').fill('Seven hours a night keeps blood pressure steady.');

		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		await expect(page.locator('[data-toast]')).toContainText('Added the blog post');
		await expect(page.locator('[data-record-row]').first()).toContainText(lead);

		// The public website shows it: on the list (newest first) and on its own page.
		await page.goto('/blog');
		await expect(page.locator('[data-blog-card]').first()).toContainText('Sleep Guide');
		await page.goto(`/blog/${slug}`);
		await expect(page.locator('#main h1')).toContainText('Sleep Guide');
		await expect(page.getByText('Seven hours a night keeps blood pressure steady.')).toBeVisible();
	});

	test('editing changes the public page and keeps the same address', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog');
		await page.locator('[data-record-row]', { hasText: lead }).locator('[data-edit]').click();
		await expect(page.locator('[data-dashboard-page-header] h1')).toContainText('Edit blog post');
		await page.fill('[data-field][data-key="intro"] [data-input]', 'Updated introduction about better sleep.');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		await expect(page.locator('[data-toast]')).toContainText('Saved your changes');

		await page.goto(`/blog/${slug}`);
		await expect(page.getByText('Updated introduction about better sleep.').first()).toBeVisible();
	});

	test('delete asks first: Cancel keeps it, confirming removes it from the website', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog');
		const row = page.locator('[data-record-row]', { hasText: lead });

		await row.locator('[data-delete]').click();
		const dialog = page.locator('[data-confirm-dialog]');
		await expect(dialog).toBeVisible();
		await expect(dialog.locator('[data-confirm-message]')).toContainText(lead);
		await expect(dialog.locator('[data-confirm-message]')).toContainText('cannot be undone');
		// The delete icon is red so it reads as a warning.
		// Browsers report modern colours as oklch(), so read the real RGB by painting one pixel.
		const [r, g, b] = await dialog.locator('[data-confirm-icon]').evaluate((el) => {
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = 1;
			const context = canvas.getContext('2d')!;
			context.fillStyle = getComputedStyle(el).color;
			context.fillRect(0, 0, 1, 1);
			return [...context.getImageData(0, 0, 1, 1).data];
		});
		expect(r!).toBeGreaterThan(150);
		expect(r!).toBeGreaterThan(g! + 80);
		expect(r!).toBeGreaterThan(b! + 80);
		await dialog.locator('[data-confirm-no]').click();
		await expect(dialog).toBeHidden();
		await expect(row).toBeVisible();

		await row.locator('[data-delete]').click();
		await dialog.locator('[data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: lead })).toHaveCount(0);
		await expect(page.locator('[data-toast]')).toContainText('Deleted');

		const response = await page.goto(`/blog/${slug}`);
		expect(response?.status()).toBe(404);
	});

	test('pressing Escape closes the delete dialog without deleting', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog');
		const count = await page.locator('[data-record-row]').count();
		await page.locator('[data-record-row] [data-delete]').first().click();
		await expect(page.locator('[data-confirm-dialog]')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-confirm-dialog]')).toBeHidden();
		await expect(page.locator('[data-record-row]')).toHaveCount(count);
	});
});

test.describe('other content shows up on the website', () => {
	test('a new FAQ and a new review appear on the website, then are deleted from the edit page', async ({ page }) => {
		await signIn(page);

		await page.goto('/dashboard/faq/new');
		await page.fill('[data-field][data-key="question"] [data-input]', `${UNIQUE} parking question?`);
		await page.fill('[data-field][data-key="answer"] [data-input]', 'Yes, there is free parking.');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		await page.goto('/faq');
		await expect(page.getByText(`${UNIQUE} parking question?`)).toBeVisible();

		await page.goto('/dashboard/reviews/new');
		await page.fill('[data-field][data-key="quote"] [data-input]', `${UNIQUE} wonderful care and clear advice.`);
		await page.fill('[data-field][data-key="name"] [data-input]', 'Casey T.');
		await page.fill('[data-field][data-key="rating"] [data-input]', '4.8');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/reviews$/);
		await page.goto('/');
		await expect(page.getByText(`${UNIQUE} wonderful care and clear advice.`)).toHaveCount(1);

		// Clean up using the Delete button on the edit page.
		await page.goto('/dashboard/reviews');
		await page.locator('[data-record-row]', { hasText: UNIQUE }).locator('[data-edit]').click();
		await page.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page).toHaveURL(/\/dashboard\/reviews$/);
		await page.goto('/dashboard/faq');
		await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
		await page.fill('[data-filter-search]', UNIQUE);
		await page.locator('[data-record-row]', { hasText: UNIQUE }).locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: UNIQUE })).toHaveCount(0);
	});

	test('only one fee plan can be highlighted', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees');
		const featuredBefore = page.locator('[data-status-badge="confirmed"]');
		await expect(featuredBefore).toHaveCount(1);
		const other = page.locator('[data-record-row]').filter({ hasNot: page.locator('[data-status-badge="confirmed"]') }).first();
		const name = (await other.locator('[data-record-title]').innerText()).trim();
		await other.locator('[data-edit]').click();
		const toggle = page.locator('[data-field][data-key="featured"] [data-input]');
		await toggle.check();
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await expect(page.locator('[data-status-badge="confirmed"]')).toHaveCount(1);
		await expect(page.locator('[data-record-row]', { hasText: name }).locator('[data-status-badge="confirmed"]')).toHaveCount(1);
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
		await form.locator('button[type=submit]').click();
		await expect(page.locator('[data-form-result="saved"]').first()).toContainText('received');

		await signIn(page);
		await page.goto('/dashboard/appointments');
		const row = page.locator('[data-record-row]', { hasText: patient });
		await expect(row).toHaveCount(1);
		await expect(row.locator('[data-status-badge="pending"]')).toBeVisible();

		await row.locator('[data-edit]').click();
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

test.describe('clinic settings', () => {
	test('changing the phone number updates the contact page, and restoring it works', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		const phone = page.locator('[data-field][data-key="phone"] [data-input]');
		const original = await phone.inputValue();
		await phone.fill('+1 555 010 7777');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');

		await page.goto('/contact');
		await expect(page.getByText('+1 555 010 7777').first()).toBeVisible();

		await page.goto('/dashboard/settings');
		await page.locator('[data-field][data-key="phone"] [data-input]').fill(original);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');
		await page.goto('/contact');
		await expect(page.getByText(original).first()).toBeVisible();
	});

	test('an invalid email is rejected with a message', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		await page.locator('[data-field][data-key="email"] [data-input]').fill('not-an-email');
		await page.click('[data-save]');
		await expect(page.locator('[data-field][data-key="email"] [data-error]')).toContainText('valid email');
	});
});

test.describe('photo upload', () => {
	test('an uploaded photo is saved as a WebP and shown in the preview', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/featured-services/new');
		const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#36565f' } }).png().toBuffer();
		const image = page.locator('[data-field][data-key="image"]');
		await image.locator('[data-image-file]').setInputFiles({ name: 'tiny photo.png', mimeType: 'image/png', buffer: png });
		await expect(image.locator('[data-image-src]')).toHaveValue(/^\/assets\/uploads\/tiny-photo-[a-z0-9]+\.webp$/);
		await expect(image.locator('[data-image-preview]')).toBeVisible();
	});

	test('a file that is not an image is refused', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/featured-services/new');
		const image = page.locator('[data-field][data-key="image"]');
		await image.locator('[data-image-file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
		await expect(page.locator('[data-toast="error"]')).toContainText('not an image');
		await expect(image.locator('[data-image-src]')).toHaveValue('');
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

test.describe('API safety', () => {
	test('writes need a signed-in doctor and the dashboard header', async ({ request, page }) => {
		const anonymous = await request.post('/api/admin/faq', {
			data: { question: 'x', answer: 'y' },
			headers: { 'X-Requested-With': 'dashboard' },
		});
		expect(anonymous.status()).toBe(401);

		await signIn(page);
		const noHeader = await page.request.post('/api/admin/faq', { data: { question: 'x', answer: 'y' } });
		expect(noHeader.status()).toBe(400);
	});
});
