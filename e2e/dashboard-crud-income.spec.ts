import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * The Finance page adds up the income entries the doctor makes. The entries are saved on the server, so these tests run
 * one at a time (the name starts with dashboard-crud) and leave no file behind.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const HEADER = { 'X-Requested-With': 'dashboard' };

const dataDir = path.join(process.cwd(), 'data');
const incomeFile = path.join(dataDir, 'income.json');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.beforeEach(() => rmSync(incomeFile, { force: true }));
test.afterAll(() => {
	rmSync(incomeFile, { force: true });
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

const pad = (n: number) => String(n).padStart(2, '0');
/** A day as YYYY-MM-DD, this many days back from today (the computer's own day, the same one the Finance page uses). */
function daysAgo(count: number): string {
	const day = new Date();
	day.setDate(day.getDate() - count);
	return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
const money = (text: string | null) => Number((text ?? '').replace(/[^\d.]/g, ''));

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function ready(page: Page, url: string) {
	await page.goto(url);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

async function addEntry(page: Page, entry: { date: string; source: string; consultations: number; income: number; note?: string }) {
	const response = await page.request.post('/api/admin/income', { data: { note: '', ...entry }, headers: HEADER });
	expect(response.status(), await response.text()).toBe(201);
}

const card = (page: Page, id: string) => page.locator(`[data-finance-card="${id}"] [data-finance-amount]`);

test.describe('Income entries', () => {
	test('the doctor adds an entry from the Finance page and the figures follow', async ({ page }) => {
		await signIn(page);
		await ready(page, '/dashboard/finance');
		await expect(page.locator('[data-finance-empty-note]')).toBeVisible();
		await page.locator('[data-finance-add]').click();
		await expect(page).toHaveURL(/\/dashboard\/income\/new$/);
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);

		await page.fill('[data-field][data-key="date"] [data-input]', daysAgo(0));
		await page.locator('[data-field][data-key="source"] [data-input]').selectOption('popular-clinic');
		await page.fill('[data-field][data-key="consultations"] [data-input]', '4');
		await page.fill('[data-field][data-key="income"] [data-input]', '280');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/income$/);
		await expect(page.locator('[data-record-row]')).toHaveCount(1);
		await expect(page.locator('[data-record-row]')).toContainText('Popular Clinic');

		await ready(page, '/dashboard/finance');
		await expect(page.locator('[data-finance-empty-note]')).toHaveCount(0);
		for (const id of ['today', 'week', 'month']) expect(money(await card(page, id).textContent()), id).toBe(280);
		await expect(page.locator('[data-finance-entries]')).toContainText('(1)');
		const popular = page.locator('[data-finance-row][data-source="popular-clinic"]');
		expect(money(await popular.locator('[data-finance-income]').textContent())).toBe(280);
		expect(Number(await popular.locator('[data-finance-consultations]').textContent())).toBe(4);
	});

	test('cards, charts, the table and the chamber filter all add up from the entries', async ({ page }) => {
		await signIn(page);
		await addEntry(page, { date: daysAgo(0), source: 'popular-clinic', consultations: 3, income: 210 });
		await addEntry(page, { date: daysAgo(0), source: 'online', consultations: 2, income: 100 });
		await addEntry(page, { date: daysAgo(3), source: 'popular-clinic', consultations: 1, income: 70 });
		await ready(page, '/dashboard/finance');

		expect(money(await card(page, 'today').textContent())).toBe(310);
		expect(money(await card(page, 'week').textContent())).toBe(380);
		// the month so far holds today; the entry three days back is in it unless the month began less than three days ago
		expect(money(await card(page, 'month').textContent())).toBeGreaterThanOrEqual(310);

		const dailyTotal = await page.locator('[data-chart="daily"] [data-bar]').evaluateAll((bars) => bars.reduce((sum, bar) => sum + Number((bar as HTMLElement).dataset.value), 0));
		expect(dailyTotal).toBe(380);

		await page.locator('[data-finance-period-tab="today"]').click();
		expect(money(await page.locator('[data-finance-total] [data-finance-income]').textContent())).toBe(310);
		expect(Number(await page.locator('[data-finance-total] [data-finance-consultations]').textContent())).toBe(5);

		await page.locator('[data-finance-chamber]').selectOption('online');
		await expect(page.locator('[data-finance-row]')).toHaveCount(1);
		expect(money(await card(page, 'today').textContent())).toBe(100);
		expect(money(await card(page, 'week').textContent())).toBe(100);
		await page.locator('[data-finance-chamber]').selectOption('all');
		expect(money(await card(page, 'week').textContent())).toBe(380);
	});

	test('an entry can be changed and deleted, and the figures follow', async ({ page }) => {
		await signIn(page);
		await addEntry(page, { date: daysAgo(0), source: 'city-care', consultations: 2, income: 90 });
		await ready(page, '/dashboard/income');
		await page.locator('[data-record-row]').locator('[data-edit]').click();
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.fill('[data-field][data-key="income"] [data-input]', '120.50');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/income$/);
		await ready(page, '/dashboard/finance');
		expect(money(await card(page, 'today').textContent())).toBe(120.5);

		await ready(page, '/dashboard/income');
		await page.locator('[data-record-row]').locator('[data-edit]').click();
		await page.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page).toHaveURL(/\/dashboard\/income$/);
		await ready(page, '/dashboard/finance');
		await expect(page.locator('[data-finance-empty-note]')).toBeVisible();
		expect(money(await card(page, 'today').textContent())).toBe(0);
	});

	test('wrong entries are refused and nothing is saved', async ({ page }) => {
		await signIn(page);
		const post = (data: Record<string, unknown>) => page.request.post('/api/admin/income', { data: { note: '', date: daysAgo(0), source: 'online', consultations: 1, income: 10, ...data }, headers: HEADER });
		expect((await post({ income: 0 })).status()).toBe(422);
		expect((await post({ income: 10.123 })).status()).toBe(422);
		expect((await post({ consultations: 0 })).status()).toBe(422);
		expect((await post({ source: 'nowhere' })).status()).toBe(422);
		expect((await post({ date: '2999-01-01' })).status()).toBe(422);
		await ready(page, '/dashboard/income');
		await expect(page.locator('[data-record-row]')).toHaveCount(0);
		await expect(page.locator('[data-empty-state]')).toBeVisible();
	});

	test('a chamber that is removed keeps its income, under the name it had', async ({ page }) => {
		await signIn(page);
		await addEntry(page, { date: daysAgo(0), source: 'popular-clinic', consultations: 1, income: 70 });
		// the entry remembers the chamber's name even when the id is no longer a chamber
		const file = path.join(dataDir, 'income.json');
		const { readFileSync, writeFileSync } = await import('node:fs');
		const entries = JSON.parse(readFileSync(file, 'utf8')) as { source: string; sourceName: string }[];
		entries[0]!.source = 'closed-chamber';
		entries[0]!.sourceName = 'Closed Chamber';
		writeFileSync(file, JSON.stringify(entries));
		await ready(page, '/dashboard/finance');
		await expect(page.locator('[data-finance-row][data-source="closed-chamber"]')).toContainText('Closed Chamber');
		expect(money(await card(page, 'today').textContent())).toBe(70);
	});

	test('someone who is not signed in cannot save an income entry', async ({ page, browser }) => {
		await signIn(page);
		const other = await (await browser.newContext()).newPage();
		const response = await other.request.post('/api/admin/income', { data: { date: daysAgo(0), source: 'online', consultations: 1, income: 10, note: '' }, headers: HEADER });
		expect([401, 403, 303]).toContain(response.status());
		await other.context().close();
		await ready(page, '/dashboard/income');
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Income');
	});
});
