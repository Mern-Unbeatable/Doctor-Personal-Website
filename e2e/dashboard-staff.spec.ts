import { expect, test, type Page } from '@playwright/test';

/**
 * Finance and Compounder management in the doctor dashboard.
 * The finance figures are generated sample data. The compounder list is saved on the server, so the tests that change it
 * are in dashboard-crud-compounders.spec.ts, which runs alone.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

const money = (text: string | null) => Number((text ?? '').replace(/[^\d.]/g, ''));

test.describe('sidebar and access', () => {
	test('Finance and Compounders are in the sidebar and need the doctor to be signed in', async ({ page, context }) => {
		await page.goto('/dashboard/finance');
		await expect(page).toHaveURL(/\/login$/);
		await context.clearCookies();
		await page.goto('/dashboard/compounders');
		await expect(page).toHaveURL(/\/login$/);

		await signIn(page);
		const sidebar = page.locator('[data-dashboard-sidebar]');
		await sidebar.getByRole('link', { name: 'Finance', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/finance$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Finance');
		await sidebar.getByRole('link', { name: 'Compounders', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/compounders$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Compounders');
	});

	test('the whole menu still fits on a 800px tall window', async ({ page }) => {
		await signIn(page);
		await page.setViewportSize({ width: 1440, height: 800 });
		await page.goto('/dashboard/finance');
		const scrolls = await page.locator('[data-dashboard-sidebar] [data-dashboard-nav]').evaluate((el) => el.scrollHeight > el.clientHeight + 1);
		expect(scrolls).toBe(false);
	});
});

test.describe('finance', () => {
	test.beforeEach(async ({ page }) => {
		await signIn(page);
		await open(page, '/dashboard/finance');
	});

	test('says clearly that the figures are sample data and shows today, week and month', async ({ page }) => {
		await expect(page.locator('[data-finance-sample-note]')).toBeVisible();
		for (const card of ['today', 'week', 'month']) {
			await expect(page.locator(`[data-finance-card="${card}"] [data-finance-amount]`)).toContainText('$');
		}
		const [today, week, month] = await Promise.all(['today', 'week', 'month'].map(async (card) => money(await page.locator(`[data-finance-card="${card}"] [data-finance-amount]`).textContent())));
		expect(week).toBeGreaterThanOrEqual(today!);
		expect(month).toBeGreaterThanOrEqual(today!);
	});

	test('four charts: daily, weekly, monthly and the chambers compared', async ({ page }) => {
		await expect(page.locator('[data-chart="daily"] [data-bar]')).toHaveCount(14);
		await expect(page.locator('[data-chart="weekly"] [data-bar]')).toHaveCount(8);
		await expect(page.locator('[data-chart="monthly"] [data-bar]')).toHaveCount(6);
		// two chambers and the online video visits
		await expect(page.locator('[data-chart="chambers"] [data-bar]')).toHaveCount(3);
		for (const chart of ['daily', 'weekly', 'monthly', 'chambers']) {
			await expect(page.locator(`[data-chart="${chart}"]`)).toHaveAttribute('aria-label', /.+/);
		}
	});

	test('the table lists every chamber and a total that adds up and matches the month card', async ({ page }) => {
		await expect(page.locator('[data-finance-row]')).toHaveCount(3);
		const incomes = await page.locator('[data-finance-row] [data-finance-income]').allTextContents();
		const counts = await page.locator('[data-finance-row] [data-finance-consultations]').allTextContents();
		const totalIncome = money(await page.locator('[data-finance-total] [data-finance-income]').textContent());
		const totalCount = Number((await page.locator('[data-finance-total] [data-finance-consultations]').textContent())!.replace(/\D/g, ''));
		expect(incomes.map(money).reduce((a, b) => a + b, 0)).toBe(totalIncome);
		expect(counts.map((c) => Number(c.replace(/\D/g, ''))).reduce((a, b) => a + b, 0)).toBe(totalCount);
		// the table shows the month so far first, the same as the month card
		expect(totalIncome).toBe(money(await page.locator('[data-finance-card="month"] [data-finance-amount]').textContent()));
		await expect(page.locator('[data-finance-row]').first().locator('[data-finance-period]')).not.toHaveText('');
	});

	test('choosing one chamber updates the cards, the charts and the table; All brings everything back', async ({ page }) => {
		const all = {
			month: money(await page.locator('[data-finance-card="month"] [data-finance-amount]').textContent()),
			daily: await page.locator('[data-chart="daily"] [data-bar]').evaluateAll((bars) => bars.reduce((sum, bar) => sum + Number((bar as HTMLElement).dataset.value), 0)),
		};
		await page.locator('[data-finance-chamber]').selectOption('popular-clinic');
		await expect(page.locator('[data-finance-row]')).toHaveCount(1);
		await expect(page.locator('[data-finance-row]')).toContainText('Popular Clinic');
		const month = money(await page.locator('[data-finance-card="month"] [data-finance-amount]').textContent());
		expect(month).toBeLessThan(all.month);
		expect(month).toBe(money(await page.locator('[data-finance-total] [data-finance-income]').textContent()));
		const daily = await page.locator('[data-chart="daily"] [data-bar]').evaluateAll((bars) => bars.reduce((sum, bar) => sum + Number((bar as HTMLElement).dataset.value), 0));
		expect(daily).toBeLessThan(all.daily);
		await expect(page.locator('[data-chart="chambers"] [data-bar]')).toHaveCount(1);

		await page.locator('[data-finance-chamber]').selectOption('all');
		await expect(page.locator('[data-finance-row]')).toHaveCount(3);
		expect(money(await page.locator('[data-finance-card="month"] [data-finance-amount]').textContent())).toBe(all.month);
	});

	test('the reporting period of the table can be today, the last 7 days or the month so far', async ({ page }) => {
		const total = async () => money(await page.locator('[data-finance-total] [data-finance-income]').textContent());
		const month = await total();
		await page.locator('[data-finance-period-tab="week"]').click();
		await expect(page.locator('[data-finance-period-tab="week"]')).toHaveAttribute('aria-pressed', 'true');
		const week = await total();
		await page.locator('[data-finance-period-tab="today"]').click();
		const today = await total();
		expect(today).toBeLessThanOrEqual(week);
		expect(week).toBeLessThanOrEqual(month);
		expect(week).toBe(money(await page.locator('[data-finance-card="week"] [data-finance-amount]').textContent()));
		expect(today).toBe(money(await page.locator('[data-finance-card="today"] [data-finance-amount]').textContent()));
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: finance and compounders do not scroll sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await signIn(page);
			for (const path of ['/dashboard/finance', '/dashboard/compounders']) {
				await open(page, path);
				if (path.endsWith('compounders')) await page.locator('[data-compounder-row]').first().locator('[data-compounder-open]').click();
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			}
		});
	}
});
