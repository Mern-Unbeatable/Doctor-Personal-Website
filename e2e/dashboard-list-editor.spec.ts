import { expect, test, type Page } from '@playwright/test';

/**
 * List fields in the dashboard (for example "What is included" of a fee plan): one input per item, an "Add item"
 * button and a remove button on every row. Nothing is saved here, so the website data is not touched.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const editor = (page: Page) => page.locator('[data-field][data-key="features"] [data-lines-editor]');
const rows = (page: Page) => editor(page).locator('[data-line-row]');
/** What would be saved: the hidden value the form reads. */
const saved = (page: Page) => editor(page).locator(':scope > textarea[data-input]').inputValue();

test.describe('list editor', () => {
	test('each item has its own box; add and remove keep the saved value in step', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees/basic');
		await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');

		const start = await rows(page).count();
		expect(start).toBeGreaterThanOrEqual(4);
		const first = (await saved(page)).split('\n');
		expect(first).toHaveLength(start);

		// add: a new empty box appears and takes the focus
		await editor(page).locator('[data-lines-add]').click();
		await expect(rows(page)).toHaveCount(start + 1);
		const added = rows(page).last().locator('[data-line]');
		await expect(added).toBeFocused();
		await added.fill('Free follow-up call');
		expect((await saved(page)).split('\n')).toEqual([...first, 'Free follow-up call']);

		// Enter starts the next item and does not submit the form
		await added.press('Enter');
		await expect(rows(page)).toHaveCount(start + 2);
		await expect(page).toHaveURL(/\/dashboard\/fees\/basic$/);
		// an empty box is not saved
		expect((await saved(page)).split('\n')).toEqual([...first, 'Free follow-up call']);

		// remove the two new rows again: the empty one goes at once, the one with text asks first
		const dialog = page.locator('[data-confirm-dialog]');
		await rows(page).last().locator('[data-line-remove]').click();
		await expect(dialog).toBeHidden();
		await rows(page).last().locator('[data-line-remove]').click();
		await dialog.locator('[data-confirm-yes]').click();
		await expect(rows(page)).toHaveCount(start);
		expect((await saved(page)).split('\n')).toEqual(first);

		// remove the first item: Cancel keeps it
		await rows(page).first().locator('[data-line-remove]').click();
		await expect(dialog).toBeVisible();
		await expect(dialog.locator('[data-confirm-message]')).toContainText(first[0]);
		await dialog.locator('[data-confirm-no]').click();
		expect((await saved(page)).split('\n')).toEqual(first);
		await rows(page).first().locator('[data-line-remove]').click();
		await dialog.locator('[data-confirm-yes]').click();
		await expect(rows(page)).toHaveCount(start - 1);
		expect((await saved(page)).split('\n')).toEqual(first.slice(1));
	});

	test('the Bangla tab keeps one box per English item, without add or remove', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/fees/basic');
		const englishCount = await rows(page).count();
		await page.goto('/dashboard/fees/basic?lang=bn');
		await expect(rows(page)).toHaveCount(englishCount);
		await expect(editor(page).locator('[data-lines-add]')).toHaveCount(0);
		await expect(editor(page).locator('[data-line-remove]')).toHaveCount(0);
	});

	test('works on a phone width too', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page);
		await page.goto('/dashboard/fees/basic');
		await expect(rows(page).first()).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});
});
