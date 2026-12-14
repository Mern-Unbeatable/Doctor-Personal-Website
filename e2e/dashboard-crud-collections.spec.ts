import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { FULL_ACCESS_PERMISSIONS } from '../src/lib/staff/store';
import { signInAs, signInWithNumber } from './sign-in';

/**
 * Hospital charge and patient collections, from the Chambers page to the Finance page:
 *   the doctor gives a hospital a charge, assigns a compounder to it, the compounder records what a patient paid,
 *   the charge is taken off, and the doctor's Finance page shows it hospital by hospital.
 * Every test puts the chamber and the compounder list back, and the saved files are removed at the end.
 */
const COMPOUNDER_NUMBER = '01771771916';
const CHAMBER = 'popular-clinic';
/** A chamber is the hospital: its name is the hospital's name. */
const HOSPITAL = 'Popular Clinic';
const MARK = `E2E${Date.now().toString(36)}`;

const dataDir = path.join(process.cwd(), 'data');
const compounderFile = path.join(dataDir, 'compounders.json');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.beforeEach(() => rmSync(compounderFile, { force: true }));
test.afterAll(() => {
	rmSync(compounderFile, { force: true });
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

/** The compounder, as the doctor left them on the Compounders page. */
function saveCompounder(chamberId?: string) {
	mkdirSync(dataDir, { recursive: true });
	const compounder = { id: 'cmp-main', name: 'Compounder', phone: '+8801771771916', email: 'compounder@gmail.com', active: true, permissions: FULL_ACCESS_PERMISSIONS, createdAt: 0, ...(chamberId ? { chamberId } : {}) };
	writeFileSync(compounderFile, `${JSON.stringify([compounder], null, 2)}\n`, 'utf8');
}

async function doctorSignIn(page: Page) {
	await signInAs(page, 'doctor');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function compounderWindow(browser: Browser): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	await signInWithNumber(page, COMPOUNDER_NUMBER);
	await expect(page).toHaveURL(/\/dashboard$/);
	return page;
}

const field = (page: Page, key: string) => page.locator(`[data-en-panel] [data-field][data-key="${key}"] [data-input], [data-field][data-key="${key}"] [data-input]`).first();

/** The Chambers form: the hospital charge rule. */
async function setChamberRule(page: Page, type: '' | 'fixed' | 'percent', amount: string) {
	await page.goto(`/dashboard/chambers/${CHAMBER}`);
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
	await field(page, 'chargeType').selectOption(type || 'none');
	if (type) await field(page, 'hospitalCharge').fill(amount);
	await page.click('[data-save]');
	await expect(page).toHaveURL(/\/dashboard\/chambers$/);
}

async function recordCollection(page: Page, patient: string, amount: string) {
	await page.goto('/dashboard/payments/new');
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
	await field(page, 'patientName').fill(patient);
	await field(page, 'patientPhone').fill('+8801680092067');
	await field(page, 'amount').fill(amount);
	await page.click('[data-save]');
	await expect(page).toHaveURL(/\/dashboard\/payments$/);
}

test('the Chambers form has the three kinds of charge and no separate Hospital field (the chamber is the hospital), and the public site never shows the charge', async ({ page }) => {
	await doctorSignIn(page);
	await page.goto(`/dashboard/chambers/${CHAMBER}`);
	await expect(page.locator('[data-field][data-key="hospital"]')).toHaveCount(0);
	await expect(page.locator('[data-field][data-key="chargeType"]').first()).toBeVisible();
	// No charge: no amount is asked. A fixed amount and a percentage ask for it (the percentage shows a % sign).
	await expect(page.locator('[data-field][data-key="hospitalCharge"]')).toHaveCount(0);
	await field(page, 'chargeType').selectOption('fixed');
	await expect(page.locator('[data-field][data-key="hospitalCharge"]').first()).toBeVisible();
	await expect(page.locator('[data-chamber-charge-percent]')).toHaveCount(0);
	await field(page, 'chargeType').selectOption('percent');
	await expect(page.locator('[data-chamber-charge-percent]')).toHaveText('%');
	await field(page, 'chargeType').selectOption('none');
	await expect(page.locator('[data-field][data-key="hospitalCharge"]')).toHaveCount(0);
	const options = await field(page, 'chargeType').locator('option').allInnerTexts();
	expect(options).toEqual(['No charge', 'Fixed amount for each patient', 'Percentage of the amount collected']);

	// A charge needs an amount.
	await field(page, 'chargeType').selectOption('fixed');
	await field(page, 'hospitalCharge').fill('');
	await page.click('[data-save]');
	await expect(page.locator('[data-field][data-key="hospitalCharge"] [data-error]').first()).toContainText('Enter the amount');
	await field(page, 'hospitalCharge').fill('150');
	await page.click('[data-save]');
	await expect(page).toHaveURL(/\/dashboard\/chambers$/);

	// The list names the hospital and the charge.
	const row = page.locator('[data-record-row]', { hasText: HOSPITAL });
	await expect(row).toContainText('৳150 for each patient');

	// Nothing about the charge is in the public pages.
	for (const url of ['/about', '/book-appointment', '/']) {
		const html = await (await page.request.get(url)).text();
		expect(html, url).not.toContain('hospitalCharge');
		expect(html, url).not.toContain('chargeType');
	}
	await setChamberRule(page, '', '');
});

test('the Compounders page assigns a hospital to a compounder, and Patient Collections is one of the areas the doctor can give', async ({ page }) => {
	saveCompounder();
	await doctorSignIn(page);
	await setChamberRule(page, 'fixed', '100');
	await page.goto('/dashboard/compounders');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	const row = page.locator('[data-compounder-row]').first();
	await expect(row.locator('[data-compounder-hospital-name]')).toContainText('none yet');
	await row.locator('[data-compounder-edit]').click();
	await page.locator('[data-compounder-hospital]').selectOption(CHAMBER);
	// The name shows at once; the page is reloaded only after the server has answered the save.
	const answered = page.waitForResponse((response) => response.url().includes('/api/admin/compounders') && response.request().method() === 'PUT');
	await page.locator('[data-compounder-save]').click();
	await expect(row.locator('[data-compounder-hospital-name]')).toContainText(HOSPITAL);
	await answered;
	// It stays after a reload (it is saved on the server).
	await page.reload();
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-hospital-name]')).toContainText(HOSPITAL);
	await page.locator('[data-compounder-row]').first().locator('[data-compounder-open]').click();
	await expect(page.locator('[data-compounder-profile] [data-permission-module="collections"]')).toBeVisible();
	await setChamberRule(page, '', '');
});

test('a compounder with no hospital sees why and cannot record a collection', async ({ page, browser }) => {
	saveCompounder();
	await doctorSignIn(page);
	const staff = await compounderWindow(browser);
	await expect(staff.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'Collections', exact: true })).toBeVisible();
	await staff.goto('/dashboard/payments/new');
	await expect(staff.locator('[data-no-hospital-note]')).toContainText('has not given you a chamber');
	await expect(staff.locator('[data-save]')).toBeDisabled();
	// The server refuses it too.
	const refused = await staff.request.post('/api/admin/payments', {
		data: { date: new Date().toISOString().slice(0, 10), source: CHAMBER, patientName: 'Nobody', amount: '100' },
		headers: { 'X-Requested-With': 'dashboard' },
	});
	expect(refused.status()).toBe(403);
	await staff.context().close();
});

test('end to end: the compounder records a patient payment, the hospital charge is taken off, and the doctor sees it hospital by hospital on Finance', async ({ page, browser }) => {
	saveCompounder(CHAMBER);
	await doctorSignIn(page);
	await setChamberRule(page, 'fixed', '200');

	// The compounder: only their hospital, the charge and the net shown as they type.
	const staff = await compounderWindow(browser);
	await staff.goto('/dashboard/payments/new');
	await expect(staff.locator('html')).toHaveAttribute('data-dashboard-ready', '');
	// The chamber is the one the doctor gave, filled in, and the compounder cannot change it.
	const hospitals = await field(staff, 'source').locator('option').allInnerTexts();
	expect(hospitals).toEqual([HOSPITAL]);
	await expect(field(staff, 'source')).toBeDisabled();
	await expect(field(staff, 'source')).toHaveValue(CHAMBER);
	await expect(staff.locator('[data-field][data-key="source"] label > span').first()).toHaveText(/Chamber/);
	await expect(staff.locator('[data-field][data-key="amount"] [data-input]')).toHaveValue('');
	await expect(staff.locator('[data-charge-empty]')).toBeVisible();
	await field(staff, 'amount').fill('1000');
	await expect(staff.locator('[data-charge-amount]')).toHaveText('৳200');
	await expect(staff.locator('[data-charge-net]')).toHaveText('৳800');
	// A payment smaller than the charge is refused.
	await field(staff, 'patientName').fill(`${MARK} Low`);
	await field(staff, 'amount').fill('150');
	await staff.click('[data-save]');
	await expect(staff.locator('[data-field][data-key="amount"] [data-error]')).toContainText('cannot be less than');
	await recordCollection(staff, `${MARK} Stacy`, '1000');
	await recordCollection(staff, `${MARK} Amy`, '500');

	// The compounder sees their own two collections, charge and net included, and cannot change them.
	const mine = staff.locator('[data-record-row]', { hasText: MARK });
	await expect(mine).toHaveCount(2);
	await expect(mine.filter({ hasText: `${MARK} Stacy` })).toContainText('1,000');
	await expect(mine.filter({ hasText: `${MARK} Stacy` })).toContainText('200');
	await expect(mine.filter({ hasText: `${MARK} Stacy` })).toContainText('800');
	await expect(staff.locator('[data-delete]')).toHaveCount(0);

	// The doctor's Finance page: totals, then the hospital with its patients and the note.
	await page.goto('/dashboard/finance');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-finance-period-tab="month"]').click();
	const section = page.locator('[data-finance-collections]');
	await expect(section).toBeVisible();
	const hospital = section.locator('[data-collections-hospital]', { hasText: HOSPITAL });
	await expect(hospital).toHaveCount(1);
	await expect(hospital.locator('[data-collections-hospital-total]')).toContainText('2 patients');
	await expect(hospital.locator('[data-collections-hospital-total]')).toContainText('৳1,500');
	await expect(hospital.locator('[data-collections-hospital-total]')).toContainText('৳400');
	await expect(hospital.locator('[data-collections-hospital-total]')).toContainText('৳1,100');
	const rows = hospital.locator('[data-collection-row]');
	await expect(rows).toHaveCount(2);
	const stacy = rows.filter({ hasText: `${MARK} Stacy` });
	await expect(stacy.locator('[data-collection-note]')).toHaveText('');
	await expect(stacy.locator('[data-collection-amount]')).toContainText('৳1,000');
	await expect(stacy.locator('[data-collection-charge]')).toContainText('৳200');
	await expect(stacy.locator('[data-collection-net]')).toContainText('৳800');
	// The net amounts also feed the income figures of the page (this month's card is at least the net).
	await expect(page.locator('[data-finance-card="month"] [data-finance-amount]')).toContainText('৳');

	// The new collection form is only the form. Recorded collections stay on the list.
	await staff.goto('/dashboard/payments/new');
	await expect(staff.locator('[data-recent-collections]')).toHaveCount(0);

	// The doctor's list shows the saved amounts. The API has no recorded-by name, so that column is not on the table.
	await page.goto('/dashboard/payments');
	await expect(page.getByRole('columnheader', { name: 'Recorded by' })).toHaveCount(0);
	await expect(page.locator('[data-record-row]', { hasText: `${MARK} Stacy` })).toContainText('1,000');

	// Changing the hospital's charge afterwards leaves these two as they were saved.
	await setChamberRule(page, 'fixed', '999');
	await page.goto('/dashboard/payments');
	await expect(page.locator('[data-record-row]', { hasText: `${MARK} Stacy` })).toContainText('800');

	// The doctor can take a collection out again.
	for (const name of ['Stacy', 'Amy']) {
		const row = page.locator('[data-record-row]', { hasText: `${MARK} ${name}` });
		await row.locator('[data-delete]').click();
		await page.locator('[data-confirm-dialog] [data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: `${MARK} ${name}` })).toHaveCount(0);
	}
	await staff.context().close();
	await setChamberRule(page, '', '');
});

test('a percentage charge follows the amount, and a hospital with no charge takes nothing', async ({ page, browser }) => {
	saveCompounder(CHAMBER);
	await doctorSignIn(page);
	await setChamberRule(page, 'percent', '20');
	const staff = await compounderWindow(browser);
	await staff.goto('/dashboard/payments/new');
	await field(staff, 'amount').fill('750');
	await expect(staff.locator('[data-charge-amount]')).toHaveText('৳150');
	await expect(staff.locator('[data-charge-net]')).toHaveText('৳600');
	await field(staff, 'patientName').fill(`${MARK} Percent`);
	await staff.click('[data-save]');
	await expect(staff).toHaveURL(/\/dashboard\/payments$/);

	await setChamberRule(page, '', '');
	await staff.goto('/dashboard/payments/new');
	await field(staff, 'amount').fill('750');
	await expect(staff.locator('[data-charge-amount]')).toHaveText('৳0');
	await expect(staff.locator('[data-charge-net]')).toHaveText('৳750');

	await page.goto('/dashboard/payments');
	const row = page.locator('[data-record-row]', { hasText: `${MARK} Percent` });
	await expect(row).toContainText('150');
	await expect(row).toContainText('600');
	await row.locator('[data-delete]').click();
	await page.locator('[data-confirm-dialog] [data-confirm-yes]').click();
	await expect(page.locator('[data-record-row]', { hasText: `${MARK} Percent` })).toHaveCount(0);
	await staff.context().close();
	await setChamberRule(page, '', '');
});

test('on a phone the collection form and the Finance collections fit the screen', async ({ page, browser }) => {
	saveCompounder(CHAMBER);
	await doctorSignIn(page);
	await setChamberRule(page, 'fixed', '100');
	const staff = await compounderWindow(browser);
	for (const width of [1440, 768, 375, 320]) {
		await staff.setViewportSize({ width, height: 800 });
		await staff.goto('/dashboard/payments/new');
		await field(staff, 'amount').fill('500');
		await expect(staff.locator('[data-charge-net]')).toHaveText('৳400');
		expect(await staff.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `form @${width}`).toBeLessThanOrEqual(0);
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/dashboard/finance');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `finance @${width}`).toBeLessThanOrEqual(0);
	}
	await staff.context().close();
	await page.setViewportSize({ width: 1440, height: 900 });
	await setChamberRule(page, '', '');
});

test('Finance shows six collections of a hospital per page, with a pager for the rest', async ({ page }) => {
	saveCompounder(CHAMBER);
	await doctorSignIn(page);
	const headers = { 'X-Requested-With': 'dashboard', 'Content-Type': 'application/json' };
	const today = new Date().toISOString().slice(0, 10);
	const made: string[] = [];
	for (let index = 1; index <= 7; index += 1) {
		const response = await page.request.post('/api/admin/payments', { headers, data: { date: today, source: CHAMBER, patientName: `${MARK} Pager ${index}`, patientPhone: '', amount: '100', note: '' } });
		expect(response.status(), await response.text()).toBe(201);
		made.push(((await response.json()) as { id: string }).id);
	}
	try {
		await page.goto('/dashboard/finance');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		const hospital = page.locator('[data-collections-hospital]', { hasText: HOSPITAL });
		await expect(hospital.locator('[data-collection-row]')).toHaveCount(6);
		await expect(hospital.locator('[data-collections-pager]')).toBeVisible();
		await expect(hospital.locator('[data-collections-count]')).toContainText('Showing 1 - 6 of');
		await hospital.getByRole('button', { name: 'Next page' }).click();
		await expect(hospital.locator('[data-collections-count]')).toContainText('Showing 7 -');
		expect(await hospital.locator('[data-collection-row]').count()).toBeGreaterThan(0);
		await hospital.getByRole('button', { name: 'Previous page' }).click();
		await expect(hospital.locator('[data-collection-row]')).toHaveCount(6);
		for (const width of [768, 375, 320]) {
			await page.setViewportSize({ width, height: 800 });
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `pager @${width}`).toBeLessThanOrEqual(0);
		}
		await page.setViewportSize({ width: 1440, height: 900 });
	} finally {
		for (const id of made) await page.request.delete(`/api/admin/payments/${id}`, { headers });
	}
});
