import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * Health Videos under the Blog page are managed in the dashboard: the doctor, and a compounder who has the Blog
 * permission, paste a YouTube link and a title and the video shows on the website. The videos and the compounder list
 * are saved on the server, so these tests run one at a time (the name starts with dashboard-crud) and leave no file behind.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const DEMO_OTP = '123456';
const COMPOUNDER_NUMBER = '01771771916';
const HEADER = { 'X-Requested-With': 'dashboard' };
const UNIQUE = `E2E ${Date.now().toString(36)}`;
const VIDEO_ID = 'AbCdEfGhIjK';
const SAMPLE_BN_TITLE = 'বাড়িতে রক্তচাপ মাপার নিয়ম';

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

async function doctorSignIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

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

/** Gives the compounder exactly these actions (the doctor's Compounders page gives whole areas; this is the same list). */
async function setActions(page: Page, permissions: Record<string, string[]>) {
	const { compounders } = (await (await page.request.get('/api/admin/compounders')).json()) as { compounders: { permissions: unknown }[] };
	compounders[0]!.permissions = permissions;
	expect((await page.request.put('/api/admin/compounders', { data: { compounders }, headers: HEADER })).ok()).toBe(true);
}

async function addVideo(page: Page, title: string, url: string) {
	await page.goto('/dashboard/videos/new');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.fill('[data-field][data-key="title"] [data-input]', title);
	await page.fill('[data-field][data-key="url"] [data-input]', url);
	await page.click('[data-save]');
}

const card = (page: Page, title: string) => page.locator('[data-blog-videos] [data-video-card]', { hasText: title });

test.describe('Health Videos: the doctor', () => {
	test('is in the Website menu and lists the sample videos', async ({ page }) => {
		await doctorSignIn(page);
		const names = (await page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]').allTextContents()).map((name) => name.trim());
		expect(names.indexOf('Health Videos')).toBe(names.indexOf('Blog') + 1);
		await page.goto('/dashboard/videos');
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Health Videos');
		await expect(page.locator('[data-record-row]')).toHaveCount(3);
	});

	test('a link that is not a YouTube video is refused and nothing is saved', async ({ page }) => {
		await doctorSignIn(page);
		await addVideo(page, `${UNIQUE} bad link`, 'https://example.com/not-youtube');
		await expect(page.locator('[data-en-panel] [data-field][data-key="url"] [data-error]')).toContainText('YouTube');
		await expect(page).toHaveURL(/\/dashboard\/videos\/new$/);
		await page.goto('/dashboard/videos');
		await expect(page.locator('[data-record-row]')).toHaveCount(3);
	});

	test('a pasted YouTube link shows on the Blog page with YouTube’s own picture, the sample videos keep their Bangla, and Delete removes it', async ({ page }) => {
		const title = `${UNIQUE} Heart care`;
		await doctorSignIn(page);
		await addVideo(page, title, `https://youtu.be/${VIDEO_ID}`);
		await expect(page).toHaveURL(/\/dashboard\/videos$/);

		await page.goto('/blog');
		await expect(card(page, title)).toBeVisible();
		await expect(card(page, title)).toHaveAttribute('href', `https://www.youtube.com/watch?v=${VIDEO_ID}`);
		await expect(card(page, title).locator('img')).toHaveAttribute('src', new RegExp(`i\\.ytimg\\.com/vi/${VIDEO_ID}/`));
		// new videos come first
		await expect(page.locator('[data-blog-videos] [data-video-card]').first()).toContainText(title);

		await page.goto('/bn/blog');
		await expect(page.locator('[data-blog-videos]')).toContainText(SAMPLE_BN_TITLE);

		await page.goto('/dashboard/videos');
		await page.locator('[data-record-row]', { hasText: title }).locator('[data-edit]').click();
		await page.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		await page.goto('/blog');
		await expect(card(page, title)).toHaveCount(0);
	});

	test('the title and the link can be changed', async ({ page }) => {
		const title = `${UNIQUE} Sleep`;
		await doctorSignIn(page);
		await addVideo(page, title, `https://www.youtube.com/watch?v=${VIDEO_ID}`);
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		await page.goto('/dashboard/videos');
		await page.locator('[data-record-row]', { hasText: title }).locator('[data-edit]').click();
		await page.fill('[data-field][data-key="title"] [data-input]', `${title} better`);
		await page.fill('[data-field][data-key="url"] [data-input]', 'https://www.youtube.com/shorts/ZyXwVuTsRqP');
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		await page.goto('/blog');
		await expect(card(page, `${title} better`)).toHaveAttribute('href', 'https://www.youtube.com/watch?v=ZyXwVuTsRqP');

		await page.goto('/dashboard/videos');
		await page.locator('[data-record-row]', { hasText: title }).locator('[data-edit]').click();
		await page.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
	});
});

test.describe('Health Videos: the compounder', () => {
	test('with the Blog permission sees the menu item and adds a video that shows on the website', async ({ page, browser }) => {
		const title = `${UNIQUE} By compounder`;
		await doctorSignIn(page);
		await setActions(page, { blog: ['view', 'create', 'edit'] });

		const staff = await compounderWindow(browser);
		const names = (await staff.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]').allTextContents()).map((name) => name.trim());
		expect(names).toContain('Health Videos');
		await addVideo(staff, title, `https://youtu.be/${VIDEO_ID}`);
		await expect(staff).toHaveURL(/\/dashboard\/videos$/);
		await staff.goto('/blog');
		await expect(card(staff, title)).toBeVisible();

		// without Delete there is no delete button and the server refuses it
		await staff.goto('/dashboard/videos');
		await staff.locator('[data-record-row]', { hasText: title }).locator('[data-edit]').click();
		await expect(staff.locator('[data-delete]')).toHaveCount(0);
		expect((await staff.request.delete('/api/admin/videos/any-video', { headers: HEADER })).status()).toBe(403);

		// the doctor removes it again
		await page.goto('/dashboard/videos');
		await page.locator('[data-record-row]', { hasText: title }).locator('[data-edit]').click();
		await page.locator('[data-delete]').click();
		await page.locator('[data-confirm-yes]').click();
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
	});

	test('without the Blog permission has no Health Videos item, cannot open the page and the server refuses', async ({ page, browser }) => {
		await doctorSignIn(page);
		await setActions(page, { faq: ['view', 'add', 'edit'] });

		const staff = await compounderWindow(browser);
		const names = (await staff.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]').allTextContents()).map((name) => name.trim());
		expect(names).not.toContain('Health Videos');
		await staff.goto('/dashboard/videos');
		await expect(staff.locator('[data-restricted-back]')).toBeVisible();
		await expect(staff.locator('[data-new-record]')).toHaveCount(0);
		expect((await staff.request.post('/api/admin/videos', { data: {}, headers: HEADER })).status()).toBe(403);
	});
});
