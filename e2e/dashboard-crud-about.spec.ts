import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * The whole About page is edited from the dashboard, section by section, in English and in Bangla, and the website
 * shows the change at once. Every test cleans up after itself (the saved file is removed at the end).
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);
const MARK = `E2E${Date.now().toString(36)}`;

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

/** One section of the form, found by its heading. */
const section = (page: Page, title: string) => page.locator('fieldset', { has: page.locator(':scope > legend', { hasText: title }) }).first();
const input = (box: ReturnType<typeof section>, key: string) => box.locator(`[data-field][data-key="${key}"] [data-input]`).first();

test.describe('About page in the dashboard', () => {
	test('is in the Website menu and has a section for every part of the About page', async ({ page }) => {
		await signIn(page);
		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'About Page', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/about$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('About Page');
		for (const title of ['Top of the page', 'Education and credentials', 'Areas of expertise', 'Why choose me', 'Treatment approach']) await expect(section(page, title)).toBeVisible();
		await expect(input(section(page, 'Top of the page'), 'title')).toHaveValue('About');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Save About page' })).toBeVisible();
	});

	test('it needs the doctor to sign in', async ({ page }) => {
		await page.goto('/dashboard/about');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('a change in every section shows on the About page, and the Bangla page keeps its Bangla', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about');
		const hero = section(page, 'Top of the page');
		await input(hero, 'title').fill(`About ${MARK}`);
		await input(hero, 'intro').fill(`${MARK} first paragraph about the doctor.`);
		await input(section(page, 'Education and credentials'), 'heading').fill(`Education ${MARK}`);
		const qualifications = section(page, 'Education and credentials').locator('[data-lines-editor]');
		const before = await qualifications.locator('[data-line-row]').count();
		await qualifications.locator('[data-lines-add]').click();
		await qualifications.locator('[data-line-row]').last().locator('[data-line]').fill(`Fellowship ${MARK}`);
		await input(section(page, 'Areas of expertise'), 'heading').fill(`Expertise ${MARK}`);
		const why = section(page, 'Why choose me');
		await input(why, 'heading').fill(`Why ${MARK}`);
		await why.locator('[data-repeater] [data-field][data-key="title"] [data-input]').first().fill(`Card ${MARK}`);
		await input(section(page, 'Treatment approach'), 'paragraphs').fill([`Approach one ${MARK}.`, `Approach two ${MARK}.`].join('\n\n'));
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('About page saved');

		await page.goto('/about');
		await expect(page.locator('#about-page-heading')).toHaveText(`About ${MARK}`);
		await expect(page.getByText(`${MARK} first paragraph about the doctor.`)).toBeVisible();
		await expect(page.locator('#education-credentials-heading')).toHaveText(`Education ${MARK}`);
		await expect(page.locator('#education-credentials li')).toHaveCount(before + 1);
		await expect(page.getByText(`Fellowship ${MARK}`)).toBeVisible();
		await expect(page.locator('#about-expertise-heading')).toHaveText(`Expertise ${MARK}`);
		await expect(page.locator('#why-choose-heading')).toHaveText(`Why ${MARK}`);
		await expect(page.locator('#why-choose h3').first()).toHaveText(`Card ${MARK}`);
		await expect(page.getByText(`Approach two ${MARK}.`)).toBeVisible();

		// The Bangla page keeps its own Bangla words.
		await page.goto('/bn/about');
		await expect(page.locator('#about-page-heading')).toHaveText('পরিচিতি');
		// Only the new qualification has no Bangla yet, so it shows in English until the doctor translates it.
		await expect(page.getByText(MARK)).toHaveCount(1);
		await expect(page.getByText(`Fellowship ${MARK}`)).toBeVisible();
	});

	test('the Bangla tab changes the Bangla page only', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about?lang=bn');
		await expect(page.locator('[data-bangla-note]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Save Bangla version' })).toBeVisible();
		const hero = section(page, 'Top of the page');
		await expect(input(hero, 'title')).toHaveValue('পরিচিতি');
		await expect(hero.locator('[data-field][data-key="title"] [data-reference]')).toContainText(`English: About ${MARK}`);
		await input(hero, 'title').fill(`আমার পরিচয় ${MARK}`);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');

		await page.goto('/bn/about');
		await expect(page.locator('#about-page-heading')).toHaveText(`আমার পরিচয় ${MARK}`);
		await page.goto('/about');
		await expect(page.locator('#about-page-heading')).toHaveText(`About ${MARK}`);
	});

	test('a section can be left without its required text: the form says so and saves nothing', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about');
		await input(section(page, 'Top of the page'), 'title').fill('');
		await page.click('[data-save]');
		await expect(page.locator('[data-field][data-key="title"] [data-error], [data-field-error]').first()).toBeVisible();
		await page.goto('/about');
		await expect(page.locator('#about-page-heading')).toHaveText(`About ${MARK}`);
	});

	test('the form fits the screen at every width', async ({ page }) => {
		await signIn(page);
		for (const width of WIDTHS) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/dashboard/about');
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${width}px`).toBe(false);
		}
	});
});
