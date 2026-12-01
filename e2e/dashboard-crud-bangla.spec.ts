import { expect, test, type Page } from '@playwright/test';
import { fillRich } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * The doctor writes the Bangla version of the website content in the dashboard (a Bangla tab next to the English
 * one) and it shows up on /bn/... while the English pages stay as they are. Every test cleans up after itself.
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const field = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"] [data-input]`).first();
/** A field written with the rich text editor. */
const richField = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"]`).first();
const MARK = `ব্যাঙ্গালা${Date.now().toString(36)}`.replace(/[0-9a-z]/g, '');

test.describe('Bangla tab', () => {
	test('records that can be translated show the tab; records that cannot, do not', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/book-appointment');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
		await expect(page.locator('[data-language-tab="en"]')).toHaveAttribute('aria-selected', 'true');

		// A new record has the same two tabs, English open.
		await page.goto('/dashboard/faq/new');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
		await expect(page.locator('[data-language-tab="en"]')).toHaveAttribute('aria-selected', 'true');
		await page.goto('/dashboard/appointments/new');
		await expect(page.locator('[data-language-tabs]')).toHaveCount(0);
		await page.goto('/dashboard/settings?section=all');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
	});

	test('the Bangla tab shows the saved Bangla, with the English text to translate from', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/book-appointment');
		await page.locator('[data-language-tab="bn"]').click();
		await expect(page).toHaveURL(/\?lang=bn$/);
		await expect(field(page, 'question')).toHaveValue(/অ্যাপয়েন্টমেন্ট/);
		await expect(page.locator('[data-field][data-key="question"] [data-reference]')).toContainText('English: How do I book an appointment?');
		await expect(page.locator('[data-bangla-note]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Save Bangla version' })).toBeVisible();
	});

	test('saving Bangla changes the Bangla page only, and survives an English edit', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/book-appointment?lang=bn');
		await fillRich(richField(page, 'answer'), `${MARK} নতুন বাংলা উত্তর।`);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');
		await expect(page).toHaveURL(/\?lang=bn$/);

		await page.goto('/bn/faq');
		await expect(page.getByText(`${MARK} নতুন বাংলা উত্তর।`)).toBeVisible();
		await page.goto('/faq');
		await expect(page.getByText(MARK)).toHaveCount(0);
		await expect(page.getByText('You can book an appointment by contacting the clinic directly')).toBeVisible();

		// An English edit leaves the Bangla alone.
		await page.goto('/dashboard/faq/book-appointment');
		await fillRich(richField(page, 'answer'), 'You can book by phone or on the website.');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		await page.goto('/faq');
		await expect(page.getByText('You can book by phone or on the website.')).toBeVisible();
		await page.goto('/bn/faq');
		await expect(page.getByText(`${MARK} নতুন বাংলা উত্তর।`)).toBeVisible();
	});

	test('a new question starts English-only, shows in English on the Bangla page, and can be translated afterwards', async ({ page }) => {
		const question = `E2E ${Date.now().toString(36)} question about parking?`;
		await signIn(page);
		await page.goto('/dashboard/faq/new');
		await field(page, 'question').fill(question);
		await fillRich(richField(page, 'answer'), 'Yes, there is free parking.');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		// The list is paginated: search for the new question so its row is on screen.
		await page.fill('[data-filter-search]', question);
		const row = page.locator('[data-record-row]', { hasText: question });
		await expect(row).toBeVisible();
		await expect(row.locator('[data-bangla-badge]')).toHaveCount(0);

		await page.goto('/bn/faq');
		await expect(page.getByText(question)).toBeVisible();

		await page.goto('/dashboard/faq');
		await page.fill('[data-filter-search]', question);
		await row.locator('[data-edit]').click();
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'question').fill('গাড়ি রাখার জায়গা আছে কি?');
		await fillRich(richField(page, 'answer'), 'হ্যাঁ, বিনামূল্যে গাড়ি রাখার ব্যবস্থা আছে।');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');

		await page.goto('/bn/faq');
		await expect(page.getByText('গাড়ি রাখার জায়গা আছে কি?')).toBeVisible();
		await page.goto('/dashboard/faq');
		await page.fill('[data-filter-search]', question);
		await expect(page.locator('[data-record-row]', { hasText: question }).locator('[data-bangla-badge]')).toBeVisible();

		await page.locator('[data-record-row]', { hasText: question }).locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: question })).toHaveCount(0);
	});

	test('a new question can be written in English, in Bangla or both: the tabs switch, and one Add saves both', async ({ page }) => {
		const question = `E2E ${Date.now().toString(36)} question about Wi-Fi?`;
		const english = page.locator('[data-en-panel]');
		const bangla = page.locator('[data-bn-panel]');
		await signIn(page);

		// Both languages: the tabs only switch what is shown, the address stays.
		await page.goto('/dashboard/faq/new');
		await english.locator('[data-field][data-key="question"] [data-input]').fill(question);
		await fillRich(english.locator('[data-field][data-key="answer"]').first(), 'Yes, there is free Wi-Fi.');
		await page.locator('[data-language-tab="bn"]').click();
		await expect(page).toHaveURL(/\/dashboard\/faq\/new$/);
		await expect(page.locator('[data-language-tab="bn"]')).toHaveAttribute('aria-selected', 'true');
		await expect(bangla).toBeVisible();
		await expect(english).toBeHidden();
		await bangla.locator('[data-field][data-key="question"] [data-input]').fill('ওয়াই-ফাই আছে কি?');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		// The list has loaded (it shows the saved message), so no redirect is still pending.
		await expect(page.locator('[data-toast]').last()).toContainText('Added the question');
		await page.goto('/faq');
		await expect(page.getByText(question)).toBeVisible();
		await page.goto('/bn/faq');
		await expect(page.getByText('ওয়াই-ফাই আছে কি?')).toBeVisible();

		// Only Bangla: the English is filled from it, so the question is added and shows on both sites.
		await page.goto('/dashboard/faq/new');
		await page.locator('[data-language-tab="bn"]').click();
		await bangla.locator('[data-field][data-key="question"] [data-input]').fill('পার্কিং আছে কি?');
		await fillRich(bangla.locator('[data-field][data-key="answer"]').first(), 'হ্যাঁ, আছে।');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		// The list has loaded (it shows the saved message), so no redirect is still pending.
		await expect(page.locator('[data-toast]').last()).toContainText('Added the question');
		await page.goto('/faq');
		await expect(page.getByText('পার্কিং আছে কি?')).toBeVisible();
		await page.goto('/bn/faq');
		await expect(page.getByText('পার্কিং আছে কি?')).toBeVisible();

		for (const text of [question, 'পার্কিং আছে কি?']) {
			await page.goto('/dashboard/faq');
			await page.fill('[data-filter-search]', text);
			await page.locator('[data-record-row]', { hasText: text }).locator('[data-delete]').click();
			await page.locator('[data-confirm-yes]').click();
			await expect(page.locator('[data-record-row]', { hasText: text })).toHaveCount(0);
		}
	});

	test('a new blog post has one Bangla section per English section, without add or remove', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		const add = page.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater] > [data-add]');
		await add.click();
		await add.click();
		await page.locator('[data-language-tab="bn"]').click();
		const sections = page.locator('[data-bn-panel] [data-field][data-key="sections"] [data-item]');
		await expect(sections).toHaveCount(2);
		await expect(page.locator('[data-bn-panel] [data-remove], [data-bn-panel] [data-add]')).toHaveCount(0);
		// A missing picture or date is on the English side: the form switches back to it.
		await page.click('[data-save]');
		await expect(page.locator('[data-language-tab="en"]')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('[data-en-panel]')).toBeVisible();
	});

	test('the Bangla tab shows the fields that are the same in both languages, and changing one there changes the record', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees/basic?lang=bn');
		const price = page.locator('[data-field][data-key="price"] [data-input]');
		await expect(price).toHaveValue('$70');
		for (const key of ['category', 'featured', 'active', 'description', 'duration']) await expect(page.locator(`[data-field][data-key="${key}"]`).first()).toBeVisible();
		await price.fill('$75');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');
		await page.goto('/dashboard/fees/basic');
		await expect(page.locator('[data-field][data-key="price"] [data-input]')).toHaveValue('$75');
		// Put it back from the English tab.
		await page.locator('[data-field][data-key="price"] [data-input]').fill('$70');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
	});

	test('a blog post is translated row by row: the rows follow the English ones and cannot be added or removed', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/diabetes-prevention');
		const englishRows = await page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]').count();
		expect(englishRows).toBeGreaterThan(0);

		await page.goto('/dashboard/blog/diabetes-prevention?lang=bn');
		const rows = page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]');
		await expect(rows).toHaveCount(englishRows);
		await expect(page.locator('[data-field][data-key="sections"] [data-add]')).toHaveCount(0);
		await expect(page.locator('[data-field][data-key="sections"] [data-remove]')).toHaveCount(0);
		await expect(page.locator('[data-field][data-key="sections"] [data-move]')).toHaveCount(0);

		await rows.first().locator('[data-field][data-key="heading"] [data-input]').first().fill('ডায়াবেটিস কী?');
		await fillRich(rows.first().locator('[data-field][data-key="body"]'), 'ডায়াবেটিস এমন এক অবস্থা, যাতে শরীর ইনসুলিন ঠিকমতো তৈরি বা ব্যবহার করতে পারে না।');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');

		// The full Bangla headline is built from its two parts, and the page no longer says the text is English.
		await page.goto('/bn/blog/understanding-diabetes-early-signs-and-prevention');
		await expect(page.getByText('ডায়াবেটিস কী?')).toBeVisible();
		await expect(page.locator('[data-untranslated-notice]')).toHaveCount(0);
		await page.goto('/blog/understanding-diabetes-early-signs-and-prevention');
		await expect(page.getByText('What Is Diabetes?')).toBeVisible();
	});

	test('the clinic address and opening hours can be written in Bangla', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings?lang=bn&section=all');
		await expect(page.locator('[data-field][data-key="location"] [data-reference]')).toContainText('California');
		// the address is a list field: one box per line
		await page.locator('[data-field][data-key="location"] [data-line]').first().fill('ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র (পরীক্ষা)');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');

		await page.goto('/bn/contact');
		await expect(page.getByText('ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র (পরীক্ষা)').first()).toBeVisible();
		await page.goto('/contact');
		await expect(page.getByText('California, US').first()).toBeVisible();

		// The English settings form still works and keeps the Bangla.
		await page.goto('/dashboard/settings?section=all');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Clinic settings saved');
		await page.goto('/bn/contact');
		await expect(page.getByText('ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র (পরীক্ষা)').first()).toBeVisible();
	});

	test('a half-empty Bangla form saves, and the empty parts stay English on the Bangla page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/reviews/michael-r?lang=bn');
		await field(page, 'quote').fill('');
		await field(page, 'role').fill('');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');
		await page.goto('/bn');
		await expect(page.getByText('Dr. Thomas took the time to listen and explain my condition clearly.')).toHaveCount(1);
	});

	test('the Bangla save needs the signed-in doctor and the dashboard header like every other save', async ({ request, page }) => {
		const anonymous = await request.put('/api/admin/faq/book-appointment?lang=bn', {
			data: { question: 'x', answer: 'y' },
			headers: { 'X-Requested-With': 'dashboard' },
		});
		expect(anonymous.status()).toBe(401);
		await signIn(page);
		const noHeader = await page.request.put('/api/admin/faq/book-appointment?lang=bn', { data: { question: 'x', answer: 'y' } });
		expect(noHeader.status()).toBe(400);
		const unknown = await page.request.put('/api/admin/faq/book-appointment?lang=fr', {
			data: { question: 'x', answer: 'y' },
			headers: { 'X-Requested-With': 'dashboard' },
		});
		expect(unknown.status()).toBe(400);
	});
});
