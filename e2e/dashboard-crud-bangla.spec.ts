import { expect, test, type Page } from '@playwright/test';
import { fillRich } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { signInAs } from './sign-in';

/**
 * The doctor writes the Bangla version of the website content in the dashboard (a Bangla tab next to the English
 * one) and it shows up on /bn/... while the English pages stay as they are. Every test cleans up after itself.
 */


const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

async function signIn(page: Page) {
	await signInAs(page, 'doctor');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const field = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"] [data-input]`).first();
/** A field written with the rich text editor. */
const richField = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"]`).first();
const MARK = `ব্যাঙ্গালা${Date.now().toString(36)}`.replace(/[0-9a-z]/g, '');

test.describe('Bangla tab', () => {
	test('records that can be translated show the tab; records that cannot, do not', async ({ page }) => {
		await signIn(page);
		// A new record has the same two tabs, English open.
		await page.goto('/dashboard/videos/new');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
		await expect(page.locator('[data-language-tab="en"]')).toHaveAttribute('aria-selected', 'true');
		await page.goto('/dashboard/appointments/new');
		await expect(page.locator('[data-language-tabs]')).toHaveCount(0);
		await page.goto('/dashboard/settings?section=all');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
	});

	test('on a new record a section can be added, removed and moved from either tab, and the other tab follows', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies/new');
		const english = page.locator('[data-en-panel] [data-field][data-key="sections"] > [data-repeater]');
		const bangla = page.locator('[data-bn-panel] [data-field][data-key="sections"] > [data-repeater]');
		const rows = (list: typeof english) => list.locator(':scope > [data-items] > [data-item]');
		const heading = (list: typeof english, index: number) => rows(list).nth(index).locator('[data-field][data-key="heading"] [data-input]').first();

		// "+ Add section" is in both tabs.
		await expect(english.locator(':scope > [data-add]')).toBeVisible();
		await page.locator('[data-language-tab="bn"]').click();
		await expect(bangla.locator(':scope > [data-add]')).toBeVisible();
		await expect(bangla.locator(':scope > [data-add]')).toContainText('Add section');

		// Add from the Bangla tab: the English tab gets the same row.
		await bangla.locator(':scope > [data-add]').click();
		await bangla.locator(':scope > [data-add]').click();
		await expect(rows(bangla)).toHaveCount(2);
		await heading(bangla, 0).fill('প্রথম');
		await heading(bangla, 1).fill('দ্বিতীয়');
		await page.locator('[data-language-tab="en"]').click();
		await expect(rows(english)).toHaveCount(2);
		await heading(english, 0).fill('First');
		await heading(english, 1).fill('Second');

		// Add from the English tab: the Bangla tab gets the same row.
		await english.locator(':scope > [data-add]').click();
		await expect(rows(english)).toHaveCount(3);
		await heading(english, 2).fill('Third');
		await page.locator('[data-language-tab="bn"]').click();
		await expect(rows(bangla)).toHaveCount(3);

		// Move the second row down in the Bangla tab: English changes too.
		await rows(bangla).nth(1).locator('[data-move="down"]').click();
		await expect(heading(bangla, 1)).toHaveValue('');
		await expect(heading(bangla, 2)).toHaveValue('দ্বিতীয়');
		await page.locator('[data-language-tab="en"]').click();
		await expect(heading(english, 1)).toHaveValue('Third');
		await expect(heading(english, 2)).toHaveValue('Second');

		// Remove the first row in the English tab: the same row goes in the Bangla tab (not the last one).
		await rows(english).nth(0).locator('[data-remove]').click();
		await page.locator('[data-confirm-dialog] [data-confirm-yes]').click();
		await expect(rows(english)).toHaveCount(2);
		await page.locator('[data-language-tab="bn"]').click();
		await expect(rows(bangla)).toHaveCount(2);
		await expect(heading(bangla, 1)).toHaveValue('দ্বিতীয়');
		await expect(heading(bangla, 0)).toHaveValue('');

		// And from the Bangla tab: the English row at the same place goes.
		await rows(bangla).nth(1).locator('[data-remove]').click();
		await page.locator('[data-confirm-dialog] [data-confirm-yes]').click();
		await expect(rows(bangla)).toHaveCount(1);
		await page.locator('[data-language-tab="en"]').click();
		await expect(rows(english)).toHaveCount(1);
		await expect(heading(english, 0)).toHaveValue('Third');
	});

	test('the Bangla tab of a saved record follows the English rows and says where to add one', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies');
		const first = await page.locator('[data-record-row] a[href^="/dashboard/case-studies/"]').first().getAttribute('href');
		await page.goto(`${first}?lang=bn`);
		await expect(page.locator('[data-rows-note]').first()).toContainText('English tab');
		await expect(page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-add]')).toHaveCount(0);
	});

	test('a new video asks for the YouTube link and the picture once, in the English tab: the Bangla tab has only the title', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/videos/new');
		await expect(page.locator('[data-en-panel] [data-field][data-key="url"]')).toBeVisible();
		await expect(page.locator('[data-en-panel] [data-field][data-key="picture"]')).toBeVisible();
		await page.locator('[data-language-tab="bn"]').click();
		await expect(page.locator('[data-bn-panel]')).toBeVisible();
		await expect(page.locator('[data-bn-panel] [data-field][data-key="title"]')).toBeVisible();
		await expect(page.locator('[data-bn-panel] [data-field][data-key="url"]')).toHaveCount(0);
		await expect(page.locator('[data-bn-panel] [data-field][data-key="picture"]')).toHaveCount(0);
		await expect(page.locator('[data-bn-panel] [data-field][data-type="image"]')).toHaveCount(0);
	});

	test('a video written only in Bangla (the link in the English tab) is added, and its Bangla title shows on the Bangla Blog page', async ({ page }) => {
		const title = `ভিডিও ${MARK}`;
		await signIn(page);
		await page.goto('/dashboard/videos/new');
		await page.locator('[data-en-panel] [data-field][data-key="url"] [data-input]').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-bn-panel] [data-field][data-key="title"] [data-input]').fill(title);
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		await page.goto('/bn/blog');
		await expect(page.locator('[data-blog-videos] [data-video-card]', { hasText: title })).toHaveCount(1);
		// Remove it again.
		await page.goto('/dashboard/videos');
		const row = page.locator('[data-record-row]', { hasText: title });
		await row.locator('[data-delete]').click();
		await page.locator('[data-confirm-dialog] [data-confirm-yes]').click();
		await expect(page.locator('[data-record-row]', { hasText: title })).toHaveCount(0);
	});

});
