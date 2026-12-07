import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The FAQ is kept by the separate backend. The public pages read it on the server, the dashboard reads and changes it from the
 * browser. Here the backend is a small stand-in (mock-backend.ts) that answers like the real one, so nothing real is touched.
 * The stand-in is shared by every test, so these run one after another and each starts from the same three questions.
 */
test.describe.configure({ mode: 'serial' });

const reset = (request: { post: (url: string) => Promise<unknown> }, empty = false) => request.post(`${MOCK_BACKEND_URL}/__reset${empty ? '?empty=1' : ''}`);
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { items: { id: string; question: { en: string; bn: string }; answer: { en: string; bn: string }; sortOrder: number; onHomePage: boolean }[] }).items;

test.beforeEach(async ({ request }) => {
	await reset(request);
});

const rows = (page: Page) => page.locator('[data-faq-row]');
const questions = (page: Page) => page.locator('[data-faq-row] [data-faq-question]');
async function openDashboard(page: Page, options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto('/dashboard/faq');
	await expect(rows(page).first()).toBeVisible();
}

test.describe('the public FAQ', () => {
	test('the FAQ page lists every question in the doctor\'s order, with the first one open', async ({ page }) => {
		await page.goto('/faq');
		const items = page.locator('#faq-page details');
		await expect(items).toHaveCount(3);
		await expect(items.nth(0)).toContainText('How do I book an appointment?');
		await expect(items.nth(2)).toContainText('Are online consultations available?');
		await expect(items.nth(0)).toContainText('Use the contact form or call the clinic.');
		await expect(page.locator('[data-faq-empty]')).toHaveCount(0);
	});

	test('the Bangla FAQ page shows the Bangla question and answer', async ({ page }) => {
		await page.goto('/bn/faq');
		await expect(page.locator('#faq-page details').first()).toContainText('অ্যাপয়েন্টমেন্ট কীভাবে বুক করব?');
		await expect(page.locator('#faq-page details').first()).toContainText('যোগাযোগ ফর্ম ব্যবহার করুন');
	});

	test('the home page strip shows only the questions marked for the home page, the first open', async ({ page }) => {
		await page.goto('/');
		const items = page.locator('#faq [data-faq-item]');
		await expect(items).toHaveCount(2);
		await expect(items.first()).toHaveAttribute('open', '');
		await expect(items.nth(1)).not.toHaveAttribute('open', '');
		await expect(page.locator('#faq')).not.toContainText('Are online consultations available?');
	});

	test('when there are no questions the pages say so instead of showing an empty list', async ({ page, request }) => {
		await reset(request, true);
		await page.goto('/faq');
		await expect(page.locator('[data-faq-empty]')).toContainText('cannot be shown right now');
		await expect(page.locator('#faq-page details')).toHaveCount(0);
		await page.goto('/bn/faq');
		await expect(page.locator('[data-faq-empty]')).toHaveText(/[ঀ-৲৴-৿]/);
		await page.goto('/');
		await expect(page.locator('#faq [data-faq-empty]')).toBeVisible();
	});
});

test.describe('the FAQ in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/faq');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('lists the questions in order, as a table with the answer and View, Edit and Delete', async ({ page }) => {
		await openDashboard(page);
		await expect(rows(page)).toHaveCount(3);
		await expect(questions(page).first()).toHaveText('How do I book an appointment?');
		await expect(rows(page).first().locator('[data-faq-answer]')).toContainText('Use the contact form');
		await expect(rows(page).first().locator('[data-bangla-badge]')).toBeVisible();
		await expect(rows(page).first().locator('a[aria-label^="View "][aria-label$=" on the website"]')).toHaveAttribute('href', '/faq');
		await expect(page.locator('[data-faq-summary]')).toHaveText('Showing 1 - 3 of 3');
		await page.locator('[data-faq-search]').fill('online');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-faq-search]').fill('zzzz');
		await expect(page.locator('[data-faq-none]')).toBeVisible();
	});

	test('a new question needs all four texts, and says which is missing', async ({ page }) => {
		await openDashboard(page);
		await page.goto('/dashboard/faq/new');
		await page.locator('[data-faq-save]').click();
		await expect(page.locator('[data-faq-error="questionEn"]')).toBeVisible();
		await expect(page.locator('[data-faq-error="answerEn"]')).toBeVisible();
		await page.locator('[data-faq-question-en]').fill('Q');
		await page.locator('[data-faq-answer-en]').fill('A');
		await page.locator('[data-faq-save]').click();
		for (const key of ['questionBn', 'answerBn']) await expect(page.locator(`[data-faq-error="${key}"]`)).toBeVisible();
		expect(await stored(page.request)).toHaveLength(3);
	});

	test('a new question is added in both languages and shows on the website', async ({ page, request }) => {
		await openDashboard(page);
		await page.locator('[data-new-record]').click();
		await page.locator('[data-faq-question-en]').fill('Is parking available?');
		await page.locator('[data-faq-answer-en]').fill('Yes, behind the clinic.');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-faq-question-bn]').fill('গাড়ি রাখার জায়গা আছে কি?');
		await page.locator('[data-faq-answer-bn]').fill('হ্যাঁ, ক্লিনিকের পেছনে।');
		await page.locator('[data-faq-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		await expect(page.locator('[data-toast]')).toContainText('Question added');
		await expect(rows(page)).toHaveCount(4);
		await expect(questions(page).last()).toHaveText('Is parking available?');
		const added = (await stored(request)).at(-1)!;
		expect(added.question).toEqual({ en: 'Is parking available?', bn: 'গাড়ি রাখার জায়গা আছে কি?' });
		expect(added.answer).toEqual({ en: 'Yes, behind the clinic.', bn: 'হ্যাঁ, ক্লিনিকের পেছনে।' });
		// the backend decides about the home page: a new question is on it, and the body never carries the flag
		expect(added.onHomePage).toBe(true);
		await page.goto('/faq');
		await expect(page.getByText('Is parking available?')).toBeVisible();
		await page.goto('/bn/faq');
		await expect(page.getByText('গাড়ি রাখার জায়গা আছে কি?')).toBeVisible();
	});

	test('editing sends only what changed', async ({ page, request }) => {
		await openDashboard(page);
		await rows(page).nth(2).locator('[data-edit]').click();
		await expect(page.locator('[data-faq-question-en]')).toHaveValue('Are online consultations available?');
		await expect(page.locator('[data-faq-home]')).toHaveCount(0);
		await page.locator('[data-faq-answer-en]').fill('Yes, by video, every weekday.');
		await page.locator('[data-faq-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		await expect(page.locator('[data-toast]')).toContainText('Question saved');
		const changed = (await stored(request)).find((item) => item.id === 'faq-3')!;
		expect(changed.answer).toEqual({ en: 'Yes, by video, every weekday.', bn: 'হ্যাঁ, ভিডিওতে।' });
		expect(changed.question.en).toBe('Are online consultations available?');
		expect(changed.onHomePage).toBe(false);
	});

	test('saving without a change goes back to the list and sends nothing', async ({ page, request }) => {
		await openDashboard(page);
		const before = JSON.stringify(await stored(request));
		await rows(page).first().locator('[data-edit]').click();
		await page.locator('[data-faq-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		expect(JSON.stringify(await stored(request))).toBe(before);
	});

	test('a question is deleted only after the doctor confirms', async ({ page, request }) => {
		await openDashboard(page);
		await rows(page).nth(1).locator('[data-faq-delete]').click();
		await expect(page.locator('[data-faq-confirm]')).toContainText('Do I need an appointment before visiting?');
		await page.locator('[data-faq-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(3);
		await rows(page).nth(1).locator('[data-faq-delete]').click();
		await page.locator('[data-faq-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('Question deleted');
		await expect(rows(page)).toHaveCount(2);
		expect((await stored(request)).map((item) => item.id)).toEqual(['faq-1', 'faq-3']);
		await page.goto('/faq');
		await expect(page.locator('#faq-page details')).toHaveCount(2);
	});

	test('the arrows change the order, and the website follows', async ({ page }) => {
		await openDashboard(page);
		await expect(rows(page).first().locator('[data-faq-up]')).toBeDisabled();
		await expect(rows(page).last().locator('[data-faq-down]')).toBeDisabled();
		await rows(page).first().locator('[data-faq-down]').click();
		await expect(questions(page).first()).toHaveText('Do I need an appointment before visiting?');
		await expect(questions(page).nth(1)).toHaveText('How do I book an appointment?');
		await page.goto('/faq');
		await expect(page.locator('#faq-page details').first()).toContainText('Do I need an appointment before visiting?');
		await openDashboard(page);
		await rows(page).nth(1).locator('[data-faq-up]').click();
		await expect(questions(page).first()).toHaveText('How do I book an appointment?');
	});

	test('a person the backend does not allow to change the FAQ is told so and nothing changes', async ({ page, request }) => {
		await openDashboard(page, { backendToken: FORBIDDEN_TOKEN });
		await expect(rows(page)).toHaveCount(3);
		await rows(page).first().locator('[data-faq-delete]').click();
		await page.locator('[data-faq-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('not deleted');
		await expect(page.locator('[data-toast]')).toContainText('permission');
		await expect(rows(page)).toHaveCount(3);
		expect(await stored(request)).toHaveLength(3);
	});

	test('when the backend cannot be reached the list says so and can be tried again', async ({ page }) => {
		await page.route('**/__backend/api/faq**', (route) => route.abort());
		await signInAs(page, 'doctor', { open: false });
		await page.goto('/dashboard/faq');
		await expect(page.locator('[data-faq-error-state]')).toContainText('cannot be reached');
		await page.unroute('**/__backend/api/faq**');
		await page.locator('[data-faq-retry]').click();
		await expect(rows(page)).toHaveCount(3);
	});
});
