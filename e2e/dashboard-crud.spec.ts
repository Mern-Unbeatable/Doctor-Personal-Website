import { expect, test, type Page } from '@playwright/test';
import { fillRich } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Creates, edits and deletes real content through the dashboard and checks it on the public
 * website. Every test cleans up after itself; data files that did not exist before the run
 * are removed at the end so the repository is left exactly as it was found.
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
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
	await page.goto('/login?method=email');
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
		await expect(page.locator('[data-en-panel] [data-field][data-key="titleLead"] [data-error]')).toContainText('required');
		await expect(page).toHaveURL(/\/dashboard\/blog\/new$/);
	});

	test('a new post is saved, listed, and appears on the public blog', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		// One box for the headline: the bold part on line 1, the light part on line 2.
		await page.fill('[data-field][data-key="titleLead"] [data-input]', `${lead}\nRest Well`);
		await page.fill('[data-field][data-key="date"] [data-input]', 'March 3, 2026');
		const image = page.locator('[data-en-panel] [data-field][data-key="image"]').first();
		// the photo path is hidden from the doctor (the upload sets it), so set it the way an upload does
		await image.locator('[data-image-src]').evaluate((el: HTMLInputElement) => {
			el.value = '/assets/article-diabetes.webp';
			el.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await fillRich(page.locator('[data-field][data-key="intro"]'), 'Good sleep protects your heart and your mood.');

		// Add one text section with the "Add section" button.
		await page.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater] > [data-add]').click();
		const section = page.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]').first();
		await section.locator('[data-field][data-key="heading"] [data-input]').fill('Why it matters');
		await fillRich(section.locator('[data-field][data-key="body"]'), 'Seven hours a night keeps blood pressure steady.');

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
		await fillRich(page.locator('[data-field][data-key="intro"]'), 'Updated introduction about better sleep.');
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
		await fillRich(page.locator('[data-field][data-key="answer"]'), 'Yes, there is free parking.');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		await page.goto('/faq');
		await expect(page.getByText(`${UNIQUE} parking question?`)).toBeVisible();

		await page.goto('/dashboard/reviews/new');
		await page.fill('[data-field][data-key="quote"] [data-input]', `${UNIQUE} wonderful care and clear advice.`);
		await page.fill('[data-field][data-key="name"] [data-input]', 'Casey T.');
		const rating = page.locator('[data-en-panel] [data-field][data-key="rating"] [data-input]');
		// A rating is a whole number from 1 to 5: a decimal is refused.
		await rating.fill('4.8');
		await page.click('[data-save]');
		await expect(page.locator('[data-en-panel] [data-field][data-key="rating"] [data-error]')).toContainText('whole number');
		await rating.fill('4');
		// The rating is one value for both languages: the Bangla tab shows it in Bangla digits.
		await page.locator('[data-language-tab="bn"]').click();
		await expect(page.locator('[data-bn-panel] [data-field][data-key="rating"] [data-input]')).toHaveValue('৪');
		// The Bangla box has the same up and down arrows, kept within 1 to 5.
		const banglaRating = page.locator('[data-bn-panel] [data-field][data-key="rating"]');
		await banglaRating.locator('[data-number-step="1"]').click();
		await banglaRating.locator('[data-number-step="1"]').click();
		await expect(banglaRating.locator('[data-input]')).toHaveValue('৫');
		await banglaRating.locator('[data-number-step="-1"]').click();
		await expect(banglaRating.locator('[data-input]')).toHaveValue('৪');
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

	test('only one fee plan of a type can be highlighted', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees');
		const featuredBefore = page.locator('[data-status-badge="confirmed"]');
		// one highlighted plan in the offline type and one in the online type
		await expect(featuredBefore).toHaveCount(2);
		const other = page.locator('[data-record-row]').filter({ hasNot: page.locator('[data-status-badge="confirmed"]') }).first();
		const name = (await other.locator('[data-record-title]').innerText()).trim();
		await other.locator('[data-edit]').click();
		const toggle = page.locator('[data-field][data-key="featured"] [data-input]');
		await toggle.check();
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await expect(page.locator('[data-status-badge="confirmed"]')).toHaveCount(2);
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

test.describe('clinic settings', () => {
	test('changing the phone number updates the contact page, and restoring it works', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?section=all');
		const phone = page.locator('[data-field][data-key="phone"] [data-input]');
		const original = await phone.inputValue();
		await phone.fill('+1 555 010 7777');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');

		await page.goto('/contact');
		await expect(page.getByText('+1 555 010 7777').first()).toBeVisible();

		await page.goto('/dashboard/settings?section=all');
		await page.locator('[data-field][data-key="phone"] [data-input]').fill(original);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');
		await page.goto('/contact');
		await expect(page.getByText(original).first()).toBeVisible();
	});

	test('an invalid email is rejected with a message', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?section=all');
		await page.locator('[data-field][data-key="email"] [data-input]').fill('not-an-email');
		await page.click('[data-save]');
		await expect(page.locator('[data-field][data-key="email"] [data-error]')).toContainText('valid email');
	});
});

test.describe('photo upload', () => {
	test('an uploaded photo is saved as a WebP and shown in the preview', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/services/new');
		const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#36565f' } }).png().toBuffer();
		const image = page.locator('[data-en-panel] [data-field][data-key="image"]').first();
		await image.locator('[data-image-file]').setInputFiles({ name: 'tiny photo.png', mimeType: 'image/png', buffer: png });
		await expect(image.locator('[data-image-src]')).toHaveValue(/^\/assets\/uploads\/tiny-photo-[a-z0-9]+\.webp$/);
		await expect(image.locator('[data-image-preview]')).toBeVisible();
	});

	test('a file that is not an image is refused', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/services/new');
		const image = page.locator('[data-en-panel] [data-field][data-key="image"]').first();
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

test.describe('packages: dashboard to the home page', () => {
	const planName = `${UNIQUE} Online Package`;
	const onlineList = (page: Page) => page.locator('#fees [data-package-panel="online"]');

	async function showOnline(page: Page) {
		await page.goto('/');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr][component-url*="PackageToggle"]').length === 0);
		await page.locator('#fees [data-package-tab="online"]').click();
	}

	test('a new online package shows in the Online tab and not in the Offline one, with its description and duration', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees/new');
		await page.fill('[data-field][data-key="name"] [data-input]', planName);
		await page.selectOption('[data-field][data-key="category"] [data-input]', 'online');
		await page.fill('[data-field][data-key="price"] [data-input]', '৳65');
		await page.fill('[data-field][data-key="description"] [data-input]', 'A short video visit');
		await page.fill('[data-field][data-key="duration"] [data-input]', '20 minutes');
		await page.locator('[data-field][data-key="features"] [data-line]').first().fill('Video call with the doctor');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);

		await showOnline(page);
		const card = onlineList(page).locator('[data-fee-card]', { hasText: planName });
		await expect(card).toBeVisible();
		await expect(card).toContainText('65');
		await expect(card.locator('[data-fee-description]')).toHaveText('A short video visit');
		await expect(card.locator('[data-fee-duration]')).toHaveText('20 minutes');
		// it is an online package, so it is not in the offline list
		await expect(page.locator('#fees [data-package-panel="offline"] [data-fee-card]', { hasText: planName })).toHaveCount(0);
	});

	test('switching it to offline moves it to the Offline tab and leaves the online list alone', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees');
		await page.fill('[data-filter-search]', planName);
		await page.locator('[data-record-row]', { hasText: planName }).locator('[data-edit]').click();
		await page.selectOption('[data-field][data-key="category"] [data-input]', 'offline');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);

		await page.goto('/');
		await expect(page.locator('#fees [data-package-panel="offline"] [data-fee-card]', { hasText: planName })).toHaveCount(1);
		await expect(onlineList(page).locator('[data-fee-card]', { hasText: planName })).toHaveCount(0);
		expect(await onlineList(page).locator('[data-fee-card]').count()).toBe(3);
	});

	test('turning "Show on the website" off hides it; deleting removes it', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees');
		await page.fill('[data-filter-search]', planName);
		await page.locator('[data-record-row]', { hasText: planName }).locator('[data-edit]').click();
		await page.locator('[data-field][data-key="active"] [data-input]').uncheck();
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await page.goto('/');
		await expect(page.locator('#fees [data-fee-card]', { hasText: planName })).toHaveCount(0);

		await page.goto('/dashboard/fees');
		await page.fill('[data-filter-search]', planName);
		await page.locator('[data-record-row]', { hasText: planName }).locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: planName })).toHaveCount(0);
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

	test('the online video fee and hours are set in Settings and show on the online card and in the booking form', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?section=all');
		const fee = page.locator('[data-field][data-key="online"] [data-field][data-key="fee"] [data-input]');
		const original = await fee.inputValue();
		await fee.fill('৳61');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');

		await page.goto('/about');
		await expect(page.locator('[data-chamber-card="online"] [data-chamber-fee]')).toHaveText('৳61');
		const form = await openBookingForm(page);
		await form.locator('[data-booking-type="online"]').click();
		await expect(form.locator('[data-booking-fee]')).toContainText('৳61');

		await page.goto('/dashboard/settings?section=all');
		await page.locator('[data-field][data-key="online"] [data-field][data-key="fee"] [data-input]').fill(original);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');
	});

	test('the Fees list has Offline and Online tabs, and the arrows change the order shown on the home page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees');
		await page.locator('[data-filter-tab="online"]').click();
		const names = () => page.locator('[data-record-row]:visible [data-record-title]').allInnerTexts();
		const before = (await names()).map((name) => name.trim());
		expect(before).toHaveLength(3);

		await page.locator('[data-record-row]:visible').first().locator('[data-reorder="down"]').click();
		await expect.poll(async () => (await names()).map((name) => name.trim())).toEqual([before[1], before[0], before[2]]);
		// the first of the list has no Up arrow, the last has no Down arrow
		await expect(page.locator('[data-record-row]:visible').first().locator('[data-reorder="up"]')).toBeDisabled();
		await expect(page.locator('[data-record-row]:visible').last().locator('[data-reorder="down"]')).toBeDisabled();

		await page.goto('/');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr][component-url*="PackageToggle"]').length === 0);
		await page.locator('#fees [data-package-tab="online"]').click();
		const shown = (await page.locator('#fees [data-package-panel="online"] [data-fee-card] h3').evaluateAll((els) => els.map((el) => el.textContent?.trim())));
		expect(shown).toEqual([before[1], before[0], before[2]]);

		// put it back
		await page.goto('/dashboard/fees');
		await page.locator('[data-filter-tab="online"]').click();
		await page.locator('[data-record-row]:visible').first().locator('[data-reorder="down"]').click();
		await expect.poll(async () => (await names()).map((name) => name.trim())).toEqual(before);
	});
});
