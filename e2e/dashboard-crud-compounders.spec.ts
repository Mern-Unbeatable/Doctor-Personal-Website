import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fillRich, richBox } from './rich-text-helper';
import path from 'node:path';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { FULL_ACCESS_PERMISSIONS, PERMISSIONS_VERSION } from '../src/lib/staff/store';

/**
 * The doctor manages the compounder, and the compounder works in the real dashboard with exactly what was given.
 * The compounder list is saved on the server, so these tests run one at a time (the name starts with dashboard-crud)
 * and the list goes back to the one from the server settings (.env) before each test and at the end.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const DEMO_OTP = '123456';
const COMPOUNDER_NUMBER = '01771771916';
const HEADER = { 'X-Requested-With': 'dashboard' };

const dataDir = path.join(process.cwd(), 'data');
const compounderFile = path.join(dataDir, 'compounders.json');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.beforeEach(() => rmSync(compounderFile, { force: true }));

/** As if the doctor had saved these ticks for the compounder from the settings (it starts with every area closed). */
function saveAccess(permissions: Record<string, readonly string[]>) {
	mkdirSync(dataDir, { recursive: true });
	const compounder = { id: 'cmp-main', name: 'Compounder', phone: '+8801771771916', email: 'compounder@gmail.com', active: true, permissions, createdAt: 0, permissionsVersion: PERMISSIONS_VERSION };
	writeFileSync(compounderFile, `${JSON.stringify([compounder], null, 2)}\n`, 'utf8');
}

const withoutFinance = () => Object.fromEntries(Object.entries(FULL_ACCESS_PERMISSIONS).filter(([id]) => id !== 'finance'));
test.afterAll(() => {
	// The list goes back to the one from the server settings, so the tests that run after this one start from it.
	rmSync(compounderFile, { force: true });
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

async function doctorSignIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function openCompounders(page: Page) {
	await page.goto('/dashboard/compounders');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

async function openProfile(page: Page) {
	await openCompounders(page);
	await page.locator('[data-compounder-row]').first().locator('[data-compounder-open]').click();
}

/** A second browser window for the compounder, signed in with the phone number. */
async function compounderWindow(browser: Browser): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(COMPOUNDER_NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page).toHaveURL(/\/dashboard$/);
	return page;
}

/** The one tick of an area in the doctor's Compounders page. */
const area = (page: Page, module: string) => page.locator(`[data-compounder-profile] [data-permission-module="${module}"]`);
const savePermissions = (page: Page) => page.locator('[data-permissions-save]').click();

/** Gives the first compounder exactly these actions, as an older saved list could have them (the page itself only gives whole areas). */
async function setActions(page: Page, permissions: Record<string, string[]>) {
	const { compounders } = (await (await page.request.get('/api/admin/compounders')).json()) as { compounders: { permissions: unknown }[] };
	compounders[0]!.permissions = permissions;
	expect((await page.request.put('/api/admin/compounders', { data: { compounders }, headers: HEADER })).ok()).toBe(true);
}
const menuOf = async (page: Page) => (await page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]').allTextContents()).map((name) => name.trim());

test.describe('compounders: list, add, edit', () => {
	test.beforeEach(async ({ page }) => {
		await doctorSignIn(page);
		await openCompounders(page);
	});

	test('shows the compounder from the server settings, active', async ({ page }) => {
		await expect(page.locator('[data-compounder-row]')).toHaveCount(1);
		// COMPOUNDER_PHONE in .env sets it; without it the fixed number is used (the demonstration number is also common).
		await expect(page.locator('[data-compounder-row]')).toContainText(/\+8801771771916|\+8802222222222/);
		await expect(page.locator('[data-compounder-status]')).toHaveAttribute('data-active', 'true');
	});

	test('a new compounder needs a name and a real phone number', async ({ page }) => {
		await page.locator('[data-compounder-add]').click();
		await page.locator('[data-compounder-save]').click();
		await expect(page.locator('[data-compounder-error="name"]')).toBeVisible();
		await expect(page.locator('[data-compounder-error="phone"]')).toBeVisible();
		await page.locator('[data-compounder-form] [name=name]').fill('Test Person');
		await page.locator('[data-compounder-form] [name=phone]').fill('12');
		await page.locator('[data-compounder-form] [name=email]').fill('nope');
		await page.locator('[data-compounder-save]').click();
		await expect(page.locator('[data-compounder-error="phone"]')).toBeVisible();
		await expect(page.locator('[data-compounder-error="email"]')).toBeVisible();
		await expect(page.locator('[data-compounder-row]')).toHaveCount(1);
	});

	test('a valid compounder is added with every area closed, saved on the server and still there after a reload', async ({ page }) => {
		await page.locator('[data-compounder-add]').click();
		await page.locator('[data-compounder-form] [name=name]').fill('Tania Akter');
		await page.locator('[data-compounder-form] [name=phone]').fill('01811223344');
		await page.locator('[data-compounder-save]').click();
		await expect(page.locator('[data-compounder-row]')).toHaveCount(2);
		const row = page.locator('[data-compounder-row]', { hasText: 'Tania Akter' });
		await expect(row).toContainText('+8801811223344');
		await expect(row.locator('[data-compounder-access-count]')).toHaveText('0');

		await openCompounders(page);
		await expect(page.locator('[data-compounder-row]', { hasText: 'Tania Akter' })).toHaveCount(1);
	});

	test('the same phone number cannot be added twice', async ({ page }) => {
		await page.locator('[data-compounder-add]').click();
		await page.locator('[data-compounder-form] [name=name]').fill('Copy Cat');
		// The number of the compounder already in the list (it comes from COMPOUNDER_PHONE in .env), without +880.
		const existing = ((await page.locator('[data-compounder-row]').first().textContent()) ?? '').match(/\+880(\d{10})/)?.[1] ?? COMPOUNDER_NUMBER;
		await page.locator('[data-compounder-form] [name=phone]').fill(existing);
		await page.locator('[data-compounder-save]').click();
		await expect(page.locator('[data-compounder-error="phone"]')).toBeVisible();
		await expect(page.locator('[data-compounder-row]')).toHaveCount(1);
	});

	test('a compounder can be renamed and keeps the access and status they had', async ({ page }) => {
		const row = page.locator('[data-compounder-row]').first();
		const before = await row.locator('[data-compounder-access-count]').textContent();
		await row.locator('[data-compounder-edit]').click();
		await page.locator('[data-compounder-form] [name=name]').fill('Renamed Person');
		await page.locator('[data-compounder-save]').click();
		await expect(page.locator('[data-compounder-row]').first()).toContainText('Renamed Person');
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-access-count]')).toHaveText(before!);
	});

	test('active and inactive can be switched, and the server remembers it', async ({ page }) => {
		await page.locator('[data-compounder-row]').first().locator('[data-compounder-open]').click();
		await page.locator('[data-compounder-profile] [data-compounder-active]').click();
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-status]')).toHaveAttribute('data-active', 'false');
		// The save is on its way: wait for it before the page is loaded again.
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await openCompounders(page);
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-status]')).toHaveAttribute('data-active', 'false');
	});
});

test.describe('compounders: permissions', () => {
	test.beforeEach(async ({ page }) => {
		saveAccess(FULL_ACCESS_PERMISSIONS);
		await doctorSignIn(page);
		await openProfile(page);
	});

	test('every area the doctor can hand out is there, and nothing that belongs to the doctor alone', async ({ page }) => {
		for (const module of ['appointments', 'patients', 'blog', 'about', 'faq', 'website', 'packages', 'fees', 'documents', 'chambers', 'reviews', 'finance', 'messages', 'settings']) {
			await expect(area(page, module), module).toBeVisible();
		}
		for (const closed of ['compounders', 'account']) {
			await expect(area(page, closed), closed).toHaveCount(0);
		}
	});

	test('each area is one tick, with no line of actions under it', async ({ page }) => {
		await expect(page.locator('[data-compounder-profile] [data-permission]')).toHaveCount(0);
		await expect(page.locator('[data-compounder-profile] input[data-permission-module]')).toHaveCount(15);
	});

	test('the compounder from the settings starts with every area ticked except Finance, Messages and Clinic Settings', async ({ page }) => {
		rmSync(compounderFile, { force: true });
		await openProfile(page);
		await expect(page.locator('[data-compounder-profile] input[data-permission-module]:checked')).toHaveCount(12);
		for (const off of ['finance', 'messages', 'settings']) await expect(area(page, off), off).not.toBeChecked();
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-access-count]')).toHaveText('12');
	});

	test('the permissions open in a side window with the areas in groups, a count, and Select all / Clear all at the top', async ({ page }) => {
		const profile = page.locator('[data-compounder-profile]');
		await expect(profile).toHaveAttribute('role', 'dialog');
		for (const group of ['clinic', 'website', 'account']) await expect(profile.locator(`[data-permission-group="${group}"]`)).toBeVisible();
		await expect(profile.locator('[data-permission-group] input[data-permission-module]')).toHaveCount(15);
		// The doctor gave every area in the settings of this test.
		await expect(page.locator('[data-permissions-count]')).toHaveText('15');
		await expect(page.locator('[data-permissions-all]')).toBeDisabled();
		await page.locator('[data-permissions-none]').click();
		await expect(page.locator('[data-permissions-count]')).toHaveText('0');
		await expect(page.locator('[data-permissions-none]')).toBeDisabled();
		await expect(profile.locator('input[data-permission-module]:checked')).toHaveCount(0);
		// Nothing is saved yet: the list behind the window still says 15.
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-access-count]')).toHaveText('15');
		await area(page, 'appointments').check();
		await area(page, 'collections').check();
		await expect(page.locator('[data-permissions-count]')).toHaveText('2');
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-access-count]')).toHaveText('2');
		await page.locator('[data-permissions-all]').click();
		await expect(page.locator('[data-permissions-count]')).toHaveText('15');
		await expect(profile.locator('input[data-permission-module]:checked')).toHaveCount(15);
		await expect(page.locator('[data-permissions-all]')).toBeDisabled();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-row]').first().locator('[data-compounder-access-count]')).toHaveText('15');
	});

	test('the window closes with the close button, the backdrop or Escape, and asks before it drops unsaved ticks', async ({ page }) => {
		const profile = page.locator('[data-compounder-profile]');
		await page.locator('[data-permissions-close]').click();
		await expect(profile).toHaveCount(0);
		await page.locator('[data-compounder-open]').first().click();
		await expect(profile).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(profile).toHaveCount(0);
		await page.locator('[data-compounder-open]').first().click();
		await page.locator('[data-permissions-backdrop]').click({ position: { x: 5, y: 5 } });
		await expect(profile).toHaveCount(0);
		// With ticks not saved, the window asks first (inside the page, no browser alert): keep editing, discard, or save.
		let browserAlerts = 0;
		page.on('dialog', (dialog) => {
			browserAlerts += 1;
			void dialog.dismiss();
		});
		await page.locator('[data-compounder-open]').first().click();
		await area(page, 'faq').uncheck();
		await page.locator('[data-permissions-close]').click();
		const ask = page.locator('[data-permissions-confirm]');
		await expect(ask).toBeVisible();
		await page.locator('[data-confirm-keep]').click();
		await expect(ask).toHaveCount(0);
		await expect(profile).toBeVisible();
		await expect(area(page, 'faq')).not.toBeChecked();
		await page.keyboard.press('Escape');
		await expect(ask).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(ask).toHaveCount(0);
		await page.locator('[data-permissions-close]').click();
		await page.locator('[data-confirm-discard]').click();
		await expect(profile).toHaveCount(0);
		await page.locator('[data-compounder-open]').first().click();
		await expect(area(page, 'faq')).toBeChecked();
		await area(page, 'faq').uncheck();
		await page.locator('[data-permissions-close]').click();
		await page.locator('[data-confirm-save]').click();
		await expect(profile).toHaveCount(0);
		await page.locator('[data-compounder-open]').first().click();
		await expect(area(page, 'faq')).not.toBeChecked();
		expect(browserAlerts).toBe(0);
	});

	test('ticking everything and then clearing it again leaves nothing to save, and closing asks nothing', async ({ page }) => {
		await expect(page.locator('[data-permissions-save]')).toBeDisabled();
		await page.locator('[data-permissions-none]').click();
		await expect(page.locator('[data-permissions-save]')).toBeEnabled();
		await page.locator('[data-permissions-all]').click();
		await expect(page.locator('[data-permissions-save]')).toBeDisabled();
		await expect(page.locator('[data-permissions-unsaved]')).toHaveCount(0);
		await page.locator('[data-permissions-close]').click();
		await expect(page.locator('[data-permissions-confirm]')).toHaveCount(0);
		await expect(page.locator('[data-compounder-profile]')).toHaveCount(0);
	});

	test('ticking everything gives every area in full', async ({ page }) => {
		await expect(page.locator('[data-compounder-profile] input[data-permission-module]:checked')).toHaveCount(15);
		await expect(page.locator('[data-permission-limited]')).toHaveCount(0);
	});

	test('nothing is saved until Save is pressed, and Undo changes puts the ticks back', async ({ page }) => {
		await expect(page.locator('[data-permissions-save]')).toBeDisabled();
		await area(page, 'faq').uncheck();
		await expect(page.locator('[data-permissions-unsaved]')).toBeVisible();
		await expect(page.locator('[data-permissions-save]')).toBeEnabled();
		await openProfile(page);
		await expect(area(page, 'faq')).toBeChecked();

		await area(page, 'faq').uncheck();
		await page.locator('[data-permissions-undo]').click();
		await expect(area(page, 'faq')).toBeChecked();
		await expect(page.locator('[data-permissions-save]')).toBeDisabled();
	});

	test('unticking an area and pressing Save takes the whole area away, and the server remembers it', async ({ page }) => {
		await area(page, 'faq').uncheck();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await expect(page.locator('[data-permissions-save]')).toBeDisabled();
		// A toast says so, with what the compounder can use now.
		const toast = page.locator('[data-toast="success"]');
		await expect(toast).toContainText('Permissions saved');
		await expect(toast).toContainText('can now use 14 of 15 areas');
		await toast.getByRole('button', { name: 'Dismiss' }).click();
		await expect(toast).toHaveCount(0);
		await openProfile(page);
		await expect(area(page, 'faq')).not.toBeChecked();
		await expect(area(page, 'blog')).toBeChecked();
	});

	test('ticking Appointments or Patients gives the whole area with one tick', async ({ page }) => {
		await area(page, 'appointments').uncheck();
		await area(page, 'patients').uncheck();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await area(page, 'appointments').check();
		await area(page, 'patients').check();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		const { compounders } = (await (await page.request.get('/api/admin/compounders')).json()) as { compounders: { permissions: Record<string, string[]> }[] };
		expect(compounders[0]!.permissions.appointments).toEqual(['view', 'create', 'edit', 'delete', 'manage']);
		expect(compounders[0]!.permissions.patients).toEqual(['view', 'add', 'edit', 'delete']);
	});

	test('an area saved with only some actions is shown as ticked, with a note', async ({ page }) => {
		await setActions(page, { blog: ['view', 'edit'] });
		await openProfile(page);
		await expect(area(page, 'blog')).toBeChecked();
		await expect(page.locator('[data-permission-limited="blog"]')).toBeVisible();
		await expect(area(page, 'faq')).not.toBeChecked();
	});
});

test.describe('what the doctor gives is what the compounder gets', () => {
	test.beforeEach(() => saveAccess(withoutFinance()));

	test('with nothing ticked the compounder sees only the overview', async ({ browser }) => {
		saveAccess({});
		const staff = await compounderWindow(browser);
		expect(await menuOf(staff)).toEqual(['Dashboard']);
		for (const path of ['/dashboard/blog', '/dashboard/messages', '/dashboard/settings', '/dashboard/finance', '/dashboard/compounders']) expect((await staff.goto(path))?.status(), path).toBe(403);
	});

	test('with everything open the menu has every content area and the compounder can reach them', async ({ browser }) => {
		const staff = await compounderWindow(browser);
		const names = await menuOf(staff);
		for (const open of ['Appointments', 'Patients', 'Patient Care', 'Blog', 'Case Studies', 'Services', 'Expertise', 'Fees', 'Chambers', 'Reviews', 'FAQ']) expect(names).toContain(open);
		for (const path of ['/dashboard/blog', '/dashboard/faq', '/dashboard/chambers', '/dashboard/reviews']) expect((await staff.goto(path))?.status(), path).toBe(200);
	});

	test('taking Blog away removes it from the menu, shows the no-access screen and refuses the API', async ({ page, browser }) => {
		const staff = await compounderWindow(browser);
		expect(await menuOf(staff)).toContain('Blog');

		await doctorSignIn(page);
		await openProfile(page);
		await area(page, 'blog').uncheck();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');

		await staff.goto('/dashboard');
		expect(await menuOf(staff)).not.toContain('Blog');
		expect(await menuOf(staff)).toContain('FAQ');
		expect((await staff.goto('/dashboard/blog'))?.status()).toBe(403);
		await expect(staff.locator('[data-dashboard-page-header] h1')).toHaveText('You do not have access to this area');
		expect((await staff.request.get('/api/admin/blog')).status()).toBe(403);
		expect((await staff.request.post('/api/admin/blog', { data: {}, headers: HEADER })).status()).toBe(403);
	});

	test('Finance is closed until the doctor ticks it; then the compounder can see and add income, and unticking closes it again', async ({ page, browser }) => {
		const staff = await compounderWindow(browser);
		expect(await menuOf(staff)).not.toContain('Finance');
		expect((await staff.goto('/dashboard/finance'))?.status()).toBe(403);
		expect((await staff.request.post('/api/admin/income', { data: {}, headers: HEADER })).status()).toBe(403);

		await doctorSignIn(page);
		await openProfile(page);
		await area(page, 'finance').check();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');

		await staff.goto('/dashboard');
		expect(await menuOf(staff)).toContain('Finance');
		expect((await staff.goto('/dashboard/finance'))?.status()).toBe(200);
		await expect(staff.locator('[data-dashboard-page-header] h1')).toHaveText('Finance');
		await expect(staff.locator('[data-finance-add]')).toBeVisible();
		expect((await staff.goto('/dashboard/income'))?.status()).toBe(200);
		// Saving income now gets past the access check (no 403): an empty entry is only refused as incomplete (422).
		expect((await staff.request.post('/api/admin/income', { data: {}, headers: HEADER })).status()).toBe(422);
		// Compounders stays the doctor's alone.
		expect((await staff.goto('/dashboard/compounders'))?.status()).toBe(403);
		expect((await staff.request.get('/api/admin/compounders')).status()).toBe(403);

		await openProfile(page);
		await area(page, 'finance').uncheck();
		await savePermissions(page);
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await staff.goto('/dashboard');
		expect(await menuOf(staff)).not.toContain('Finance');
		expect((await staff.goto('/dashboard/finance'))?.status()).toBe(403);
	});

	test("Messages and Settings open with their tick; the doctor's account card is not shown and Settings without Edit cannot save", async ({ page, browser }) => {
		const staff = await compounderWindow(browser);
		const names = await menuOf(staff);
		for (const open of ['Messages', 'Settings']) expect(names).toContain(open);
		expect(names).not.toContain('Compounders');
		expect((await staff.goto('/dashboard/messages'))?.status()).toBe(200);
		expect((await staff.goto('/dashboard/settings'))?.status()).toBe(200);
		await expect(staff.locator('[data-account-card]')).toHaveCount(0);
		await expect(staff.locator('[data-save]')).toBeVisible();

		await doctorSignIn(page);
		await setActions(page, { settings: ['view'] });
		await staff.goto('/dashboard/settings');
		await expect(staff.locator('[data-readonly-note]')).toContainText('Only the doctor can give you permission');
		expect((await staff.request.put('/api/admin/clinic', { data: {}, headers: HEADER })).status()).toBe(403);
		expect((await staff.goto('/dashboard/messages'))?.status()).toBe(403);
	});

	test('with Finance view only the compounder sees the figures but cannot add income', async ({ page, browser }) => {
		await doctorSignIn(page);
		await setActions(page, { finance: ['view'] });
		const staff = await compounderWindow(browser);
		expect((await staff.goto('/dashboard/finance'))?.status()).toBe(200);
		await expect(staff.locator('[data-finance-add]')).toHaveCount(0);
		expect((await staff.request.post('/api/admin/income', { data: {}, headers: HEADER })).status()).toBe(403);
	});

	test('without Delete the compounder has no delete button and the server refuses a delete; Create and Edit still work', async ({ page, browser }) => {
		await doctorSignIn(page);
		await openProfile(page);
		await setActions(page, { blog: ['view', 'create', 'edit', 'publish'], faq: ['view'] });

		const staff = await compounderWindow(browser);
		await staff.goto('/dashboard/blog');
		await expect(staff.locator('[data-new-record]')).toBeVisible();
		await expect(staff.locator('[data-record-row]').first().locator('[data-edit]')).toBeVisible();
		await expect(staff.locator('[data-delete]')).toHaveCount(0);
		expect((await staff.request.delete('/api/admin/blog/any-post', { headers: HEADER })).status()).toBe(403);
	});

	test('with view only the compounder can read but not add, change or delete', async ({ page, browser }) => {
		await doctorSignIn(page);
		await openProfile(page);
		await setActions(page, { blog: ['view'], faq: ['view'] });

		const staff = await compounderWindow(browser);
		await staff.goto('/dashboard/blog');
		await expect(staff.locator('[data-record-row]').first()).toBeVisible();
		await expect(staff.locator('[data-new-record], [data-edit], [data-delete]')).toHaveCount(0);
		expect((await staff.request.post('/api/admin/blog', { data: {}, headers: HEADER })).status()).toBe(403);
		const first = await staff.locator('[data-record-row] [data-edit]').count();
		expect(first).toBe(0);
	});

	test('a compounder who adds and edits a blog post changes the real website', async ({ page, browser }) => {
		const unique = `Staff ${Date.now().toString(36)}`;
		const lead = `${unique} Winter Care:`;
		const staff = await compounderWindow(browser);
		await staff.goto('/dashboard/blog/new');
		await staff.fill('[data-field][data-key="titleLead"] [data-input]', `${lead}\nStay Well`);
		await staff.fill('[data-field][data-key="date"] [data-input]', 'March 3, 2026');
		const image = staff.locator('[data-en-panel] [data-field][data-key="image"]');
		await image.locator('[data-image-src]').evaluate((el: HTMLInputElement) => {
			el.value = '/assets/article-diabetes.webp';
			el.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await fillRich(staff.locator('[data-field][data-key="intro"]'), 'Keep warm and keep taking your medicine.');
		await staff.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater] > [data-add]').click();
		const section = staff.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]').first();
		await section.locator('[data-field][data-key="heading"] [data-input]').fill('Why it matters');
		await fillRich(section.locator('[data-field][data-key="body"]'), 'Cold weather raises blood pressure.');
		await staff.click('[data-save]');
		await expect(staff).toHaveURL(/\/dashboard\/blog$/);
		await expect(staff.locator('[data-record-row]').first()).toContainText(lead);

		// the public website shows it, the same as when the doctor adds a post
		await page.goto('/blog');
		await expect(page.locator('[data-blog-card]').first()).toContainText('Winter Care');

		// and the compounder can edit it
		await staff.locator('[data-record-row]', { hasText: lead }).locator('[data-edit]').click();
		await fillRich(staff.locator('[data-field][data-key="intro"]'), 'Updated by the compounder.');
		await staff.click('[data-save]');
		await expect(staff).toHaveURL(/\/dashboard\/blog$/);
		await doctorSignIn(page);
		await page.goto('/dashboard/blog');
		await page.locator('[data-record-row]', { hasText: lead }).locator('[data-edit]').click();
		await expect(richBox(page.locator('[data-field][data-key="intro"]'))).toHaveText('Updated by the compounder.');
	});

	test('switching the compounder off ends their access at once', async ({ page, browser }) => {
		const staff = await compounderWindow(browser);
		await doctorSignIn(page);
		await openProfile(page);
		await page.locator('[data-compounder-profile] [data-compounder-active]').click();
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');
		await staff.goto('/dashboard/blog');
		await expect(staff).toHaveURL(/\/login$/);
		expect((await staff.request.get('/api/admin/blog')).status()).toBe(401);
	});

	test('a switched-off compounder is told so at sign-in', async ({ page, browser }) => {
		await doctorSignIn(page);
		await openProfile(page);
		await page.locator('[data-compounder-profile] [data-compounder-active]').click();
		await expect(page.locator('[data-compounder-saved]')).toHaveText('Saved');

		const other = await (await browser.newContext()).newPage();
		await other.goto('/login');
		await other.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await other.locator('[data-phone-input]').fill(COMPOUNDER_NUMBER);
		await other.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...DEMO_OTP].entries()) await other.locator('[data-otp-input]').nth(index).fill(digit);
		await other.locator('[data-otp-verify]').click();
		await expect(other.locator('[data-otp-server-error]')).toContainText('switched off');
	});
});
