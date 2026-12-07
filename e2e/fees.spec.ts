import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The consultation fees are kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is
 * shared, so these run one after another and each starts from the same seven plans (one of them hidden from the website).
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

// Leave the shared stand-in as it was found for the specs that run after this one.
test.afterAll(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

interface Stored {
	id: string;
	name: { en: string; bn: string };
	type: string;
	priceText: string;
	perLabel: { en: string; bn: string };
	highlighted: boolean;
	showOnWebsite: boolean;
	includedItems: { en: string; bn: string }[];
	shortDescription: { en: string; bn: string } | null;
}
const rows = (page: Page) => page.locator('[data-record-row]');
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { fees: Stored[] }).fees;
const panelText = async (page: Page, category: 'offline' | 'online') => (await page.locator(`[data-package-panel="${category}"]`).textContent()) ?? '';

async function open(page: Page, path = '/dashboard/fees', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the fees on the website', () => {
	test('the home page shows the plans the doctor shows, in English and in Bangla, and leaves out the hidden one', async ({ page }) => {
		await page.goto('/');
		const offline = await panelText(page, 'offline');
		expect(offline).toContain('Basic Consultation');
		expect(offline).toContain('৳1000');
		expect(offline).toContain('30 minutes');
		expect(offline).not.toContain('Private Plan');
		expect(await panelText(page, 'online')).toContain('Online Care Plan');
		await expect(page.locator('[data-package-panel="offline"] [data-fee-card]')).toHaveCount(3);
		await page.goto('/bn');
		expect(await panelText(page, 'offline')).toContain('সাধারণ পরামর্শ');
		// a plan with no Bangla text keeps its English
		expect(await panelText(page, 'offline')).toContain('Detailed medical consultation');
	});

	test('the home page still opens when the backend cannot be reached', async ({ page }) => {
		await page.route('**/api/fees**', (route) => route.abort());
		const response = await page.goto('/');
		expect(response?.status()).toBe(200);
	});
});

test.describe('the fees in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/fees');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('lists every plan (the hidden one too), can be searched and filtered, and has no order arrows', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(7);
		await expect(rows(page).filter({ hasText: 'Private Plan' }).locator('[data-fee-hidden]')).toBeVisible();
		await expect(rows(page).filter({ hasText: 'Standard Care Plan' }).locator('[data-fee-highlight]')).toContainText('Featured');
		await expect(rows(page).filter({ hasText: /^\s*Basic Consultation/ }).locator('[data-fee-highlight]')).not.toContainText('Featured');
		await expect(page.locator('[data-record-row] [aria-label*="Move" i]')).toHaveCount(0);
		await page.locator('[data-fee-filter="ONLINE"]').click();
		await expect(rows(page)).toHaveCount(3);
		await page.locator('[data-fee-filter="all"]').click();
		await page.locator('[data-fee-search]').fill('standard');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-fee-search]').fill('nothing here');
		await expect(page.locator('[data-fee-none]')).toBeVisible();
	});

	test('a new plan needs the English name, a numeric price and one included item', async ({ page, request }) => {
		await open(page, '/dashboard/fees/new');
		await page.locator('[data-save]').click();
		await expect(page.locator('[data-fee-field-error="nameEn"]')).toBeVisible();
		await expect(page.locator('[data-fee-field-error="price"]')).toBeVisible();
		await expect(page.locator('[data-fee-field-error="itemsEn"]')).toBeVisible();
		await page.locator('[data-fee-name]').fill('Family Plan');
		await page.locator('[data-fee-price]').fill('free');
		await page.locator('[data-fee-items]').fill('Check-up');
		await page.locator('[data-save]').click();
		await expect(page.locator('[data-fee-field-error="price"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(7);
	});

	test('a plan is added with the price as a number, and shows on the home page', async ({ page, request }) => {
		await open(page, '/dashboard/fees/new');
		await page.locator('[data-fee-name]').fill('Family Plan');
		await page.locator('[data-fee-price]').fill('৳ 1200');
		await page.locator('[data-fee-items]').fill('Check-up for two\nDiet advice');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await expect(page.locator('[data-toast]').first()).toContainText('Fee plan added');
		await expect(rows(page)).toHaveCount(8);
		const added = (await stored(request)).at(-1)!;
		expect(added).toMatchObject({ name: { en: 'Family Plan', bn: '' }, type: 'OFFLINE', priceText: '1200', perLabel: { en: 'per visit', bn: 'প্রতি ভিজিট' }, highlighted: false, showOnWebsite: true });
		expect(added.includedItems.map((item) => item.en)).toEqual(['Check-up for two', 'Diet advice']);
		await page.goto('/');
		expect(await panelText(page, 'offline')).toContain('Family Plan');
		expect(await panelText(page, 'offline')).toContain('৳1200');
	});

	test('an online plan is added in both languages', async ({ page, request }) => {
		await open(page, '/dashboard/fees/new');
		await page.locator('[data-fee-name]').fill('Video Visit');
		await page.locator('[data-fee-type]').selectOption('online');
		await page.locator('[data-fee-price]').fill('500');
		await page.locator('[data-fee-items]').fill('Video call');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-fee-name-bn]').fill('ভিডিও ভিজিট');
		await page.locator('[data-fee-items-bn]').fill('ভিডিও কল');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		const added = (await stored(request)).at(-1)!;
		expect(added).toMatchObject({ type: 'ONLINE', name: { en: 'Video Visit', bn: 'ভিডিও ভিজিট' }, perLabel: { en: 'per session', bn: 'প্রতি সেশন' } });
		expect(added.includedItems).toEqual([{ en: 'Video call', bn: 'ভিডিও কল' }]);
		await page.goto('/bn');
		expect(await panelText(page, 'online')).toContain('ভিডিও ভিজিট');
	});

	test('highlighting a plan moves the highlight of its type (the backend does it) and the list shows it', async ({ page, request }) => {
		await open(page, '/dashboard/fees/basic');
		await page.locator('[data-fee-highlight]').check();
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		const plans = await stored(request);
		expect(plans.find((plan) => plan.id === 'basic')!.highlighted).toBe(true);
		expect(plans.find((plan) => plan.id === 'standard')!.highlighted).toBe(false);
		// the other type keeps its own highlight
		expect(plans.find((plan) => plan.id === 'online-care')!.highlighted).toBe(true);
		await expect(rows(page).filter({ hasText: /^\s*Basic Consultation/ }).locator('[data-fee-highlight]')).toContainText('Featured');
		await expect(rows(page).filter({ hasText: 'Standard Care Plan' }).locator('[data-fee-highlight]')).not.toContainText('Featured');
	});

	test('editing sends only what changed, and a cleared duration is removed', async ({ page, request }) => {
		await open(page, '/dashboard/fees/standard');
		await expect(page.locator('[data-fee-name]')).toHaveValue('Standard Care Plan');
		await expect(page.locator('[data-fee-duration]')).toHaveValue('30 minutes');
		await page.locator('[data-fee-price]').fill('1100');
		await page.locator('[data-fee-duration]').fill('');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await expect(page.locator('[data-toast]').first()).toContainText('Fee plan saved');
		const saved = (await stored(request)).find((plan) => plan.id === 'standard')! as Stored & { duration: unknown };
		expect(saved.priceText).toBe('1100');
		expect(saved.duration).toBeNull();
		expect(saved.name.en).toBe('Standard Care Plan');
		expect(saved.highlighted).toBe(true);
	});

	test('a plan switched off for the website disappears from the home page but stays in the dashboard', async ({ page }) => {
		await open(page, '/dashboard/fees/basic');
		await page.locator('[data-fee-show]').uncheck();
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/fees$/);
		await expect(rows(page).filter({ hasText: /^\s*Basic Consultation/ }).locator('[data-fee-hidden]')).toBeVisible();
		await page.goto('/');
		expect(await panelText(page, 'offline')).not.toContain('Basic Consultation');
	});

	test('a plan that does not exist says so', async ({ page }) => {
		await open(page, '/dashboard/fees/not-there');
		await expect(page.locator('[data-fee-error]')).toContainText('no longer exists');
	});

	test('a plan is deleted only after the doctor confirms', async ({ page, request }) => {
		await open(page);
		const row = rows(page).filter({ hasText: 'Private Plan' });
		await row.locator('[data-fee-delete]').click();
		await expect(page.locator('[data-fee-confirm]')).toContainText('Private Plan');
		await page.locator('[data-fee-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(7);
		await row.locator('[data-fee-delete]').click();
		await page.locator('[data-fee-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('Fee plan deleted');
		await expect(rows(page)).toHaveCount(6);
		expect((await stored(request)).map((plan) => plan.id)).not.toContain('private-plan');
	});

	test('a person the backend does not allow to change the fees is told so and nothing changes', async ({ page, request }) => {
		await open(page, '/dashboard/fees', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-fee-delete]').click();
		await page.locator('[data-fee-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('not deleted');
		await expect(page.locator('[data-toast]').first()).toContainText('permission');
		expect(await stored(request)).toHaveLength(7);
	});
});
