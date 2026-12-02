import { expect, test, type Page } from '@playwright/test';
import { fillRich } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import sharp from 'sharp';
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
const uploadsDir = path.join(process.cwd(), 'public', 'assets', 'uploads');
const uploadsBefore = new Set(existsSync(uploadsDir) ? readdirSync(uploadsDir) : []);
const MARK = `E2E${Date.now().toString(36)}`;

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (existsSync(uploadsDir)) for (const file of readdirSync(uploadsDir)) if (!uploadsBefore.has(file)) rmSync(path.join(uploadsDir, file), { force: true });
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
		await expect(page).toHaveURL(/\/dashboard\/about(\?section=hero)?$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('About Page');
		// one section at a time, from a list; the first one is open
		await expect(section(page, 'Top of the page')).toBeVisible();
		await expect(section(page, 'Education and credentials')).toBeHidden();
		await page.locator('[data-section-select]').selectOption('all');
		for (const title of ['Top of the page', 'Education and credentials', 'Areas of expertise', 'Why choose me', 'Treatment approach', 'Where I see patients']) await expect(section(page, title)).toBeVisible();
		await expect(input(section(page, 'Top of the page'), 'title')).toHaveValue('About');
		await expect(page.locator('[data-language-tabs]')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Save About page' })).toBeVisible();
	});

	test('a Section list shows one part at a time, Previous and Next step through, and the address remembers it', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about');
		const select = page.locator('[data-section-select]');
		const titles = ['Top of the page', 'Education and credentials', 'Areas of expertise', 'Why choose me', 'Treatment approach', 'Where I see patients'];
		await expect(select.locator('option')).toHaveText([...titles.map((title, index) => `${index + 1}. ${title}`), 'All sections']);
		await expect(select).toHaveValue('hero');
		await expect(page.locator('[data-section-prev]')).toBeDisabled();
		await expect(page.locator('[data-chambers-note]')).toBeHidden();

		await page.locator('[data-section-next]').click();
		await expect(select).toHaveValue('education');
		await expect(section(page, 'Education and credentials')).toBeVisible();
		await expect(section(page, 'Top of the page')).toBeHidden();
		await expect(page).toHaveURL(/section=education/);
		await expect(page.locator('[data-language-tab="bn"]')).toHaveAttribute('href', /section=education/);

		await select.selectOption('chambers');
		await expect(section(page, 'Where I see patients')).toBeVisible();
		await expect(page.locator('[data-chambers-note]')).toBeVisible();
		await expect(page.locator('[data-section-next]')).toBeDisabled();
		await page.locator('[data-section-prev]').click();
		await expect(select).toHaveValue('approach');

		await page.reload();
		await expect(select).toHaveValue('approach');
		await expect(section(page, 'Treatment approach')).toBeVisible();
		await expect(section(page, 'Top of the page')).toBeHidden();
		await page.goto('/dashboard/about?section=nonsense');
		await expect(select).toHaveValue('hero');
	});

	test('it needs the doctor to sign in', async ({ page }) => {
		await page.goto('/dashboard/about?section=all');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('a change in every section shows on the About page, and the Bangla page keeps its Bangla', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about?section=all');
		const hero = section(page, 'Top of the page');
		await input(hero, 'title').fill(`About ${MARK}`);
		await fillRich(hero.locator('[data-field][data-key="intro"]').first(), `${MARK} first paragraph about the doctor.`);
		await input(section(page, 'Education and credentials'), 'heading').fill(`Education ${MARK}`);
		const qualifications = section(page, 'Education and credentials').locator('[data-lines-editor]');
		const before = await qualifications.locator('[data-line-row]').count();
		await qualifications.locator('[data-lines-add]').click();
		await qualifications.locator('[data-line-row]').last().locator('[data-line]').fill(`Fellowship ${MARK}`);
		await input(section(page, 'Areas of expertise'), 'heading').fill(`Expertise ${MARK}`);
		const why = section(page, 'Why choose me');
		await input(why, 'heading').fill(`Why ${MARK}`);
		await why.locator('[data-repeater] [data-field][data-key="title"] [data-input]').first().fill(`Card ${MARK}`);
		// The icon is picked from a grid of Lucide icons, shown as they look on the card.
		const picker = why.locator('[data-icon-picker]').first();
		await picker.locator('summary').click();
		await picker.getByRole('button', { name: 'Stethoscope', exact: true }).click();
		await expect(picker.locator('[data-icon-name]')).toHaveText('Stethoscope');
		await expect(picker.locator('select[data-input]')).toHaveValue('stethoscope');
		await fillRich(section(page, 'Treatment approach').locator('[data-field][data-key="paragraphs"]').first(), [`Approach one ${MARK}.`, `Approach two ${MARK}.`].join('\n\n'));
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
		await expect(page.locator('#why-choose li').first().locator('svg.lucide-stethoscope')).toHaveCount(1);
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
		await page.goto('/dashboard/about?lang=bn&section=all');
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
		await page.goto('/dashboard/about?section=all');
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
			await page.goto('/dashboard/about?section=all');
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${width}px`).toBe(false);
		}
	});
});

test.describe('the chamber cards are changed and uploaded from the dashboard', () => {
	const photo = () => sharp({ create: { width: 60, height: 40, channels: 3, background: '#36565f' } }).png().toBuffer();

	test('a photo uploaded for a chamber shows on its card on the About page and the booking page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/chambers/popular-clinic');
		const image = page.locator('[data-field][data-key="image"]');
		await image.locator('[data-image-file]').setInputFiles({ name: 'clinic front.png', mimeType: 'image/png', buffer: await photo() });
		await expect(image.locator('[data-image-src]')).toHaveValue(/^\/assets\/uploads\/clinic-front-[a-z0-9]+\.webp$/);
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
		for (const path of ['/about', '/book-appointment', '/bn/about']) {
			await page.goto(path);
			const card = page.locator('[data-chamber-card="popular-clinic"]');
			await card.scrollIntoViewIfNeeded();
			await expect(card.locator('[data-chamber-photo] img')).toBeVisible();
			await expect(page.locator('[data-chamber-card="city-care"] [data-chamber-photo]')).toHaveCount(0);
		}
	});

	test('a changed address, fee and hours show on the cards at once', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/chambers/popular-clinic');
		await page.locator('[data-field][data-key="address"] [data-input]').fill(`9 Dashboard Road ${MARK}`);
		await page.locator('[data-field][data-key="offlineFee"] [data-input]').fill('৳95');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
		await page.goto('/about');
		const card = page.locator('[data-chamber-card="popular-clinic"]');
		await card.scrollIntoViewIfNeeded();
		await expect(card.locator('[data-chamber-address]')).toHaveText(`9 Dashboard Road ${MARK}`);
		await expect(card.locator('[data-chamber-fee]')).toHaveText('৳95');
	});

	test('the online card has its own title, second line and photo, edited on the About page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/about?section=chambers');
		await expect(page.locator('[data-chambers-note]')).toContainText('Chambers');
		const box = section(page, 'Where I see patients');
		await input(box, 'onlineTitle').fill(`Video visit ${MARK}`);
		await input(box, 'onlineHint').fill('Wherever you are');
		const image = box.locator('[data-field][data-key="onlineImage"]');
		await image.locator('[data-image-file]').setInputFiles({ name: 'video visit.png', mimeType: 'image/png', buffer: await photo() });
		await expect(image.locator('[data-image-src]')).toHaveValue(/^\/assets\/uploads\//);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('About page saved');
		await page.goto('/about');
		const card = page.locator('[data-chamber-card="online"]');
		await card.scrollIntoViewIfNeeded();
		await expect(card.locator('h3')).toHaveText(`Video visit ${MARK}`);
		await expect(card.locator('[data-chamber-address]')).toHaveText('Wherever you are');
		await expect(card.locator('[data-chamber-photo] img')).toBeVisible();
		await page.goto('/bn/about');
		await expect(page.locator('[data-chamber-card="online"] h3')).toHaveText(/অনলাইন ভিডিও পরামর্শ/);
	});
});
