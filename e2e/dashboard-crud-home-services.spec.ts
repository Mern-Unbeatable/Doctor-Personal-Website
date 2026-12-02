import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * There is no separate "Home Services" list: the "My Services" carousel on the home page (and the booking form's service
 * list) shows the services of the Services page, so the doctor keeps one list. Every test cleans up after itself.
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const MARK = `E2E${Date.now().toString(36)}`;

const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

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

const carouselTitles = (page: Page) => page.locator('#services [data-carousel-card] [data-services-label] > span:first-child').allTextContents();

test('the dashboard has no Home Services item or page: the Services list is the only one', async ({ page }) => {
	await signIn(page);
	const sidebar = page.locator('[data-dashboard-sidebar]');
	await expect(sidebar.getByRole('link', { name: 'Services', exact: true })).toBeVisible();
	await expect(sidebar.getByText('Home Services')).toHaveCount(0);
	const response = await page.goto('/dashboard/featured-services');
	expect(response?.status()).toBe(404);
	await expect(page.getByText('Not found')).toBeVisible();
});

test('the home page My Services carousel shows the services of the Services page, in the same order', async ({ page }) => {
	await page.goto('/services');
	const listed = await page.locator('main a[href^="/services/"]').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')))]);
	expect(listed.length).toBeGreaterThanOrEqual(5);
	await page.goto('/');
	const hrefs = await page.locator('#services [data-carousel-card] a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
	expect(hrefs).toEqual(listed);
	expect((await carouselTitles(page)).length).toBe(listed.length);
});

test('renaming a service changes the home page carousel and the booking form list; the name is put back after', async ({ page }) => {
	await signIn(page);
	const original = 'General Medicine Consultation';
	const renamed = `${original} ${MARK}`;
	const rename = async (from: string, to: string) => {
		await page.goto('/dashboard/services/general-medicine');
		await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
		const title = page.locator('[data-en-panel] [data-field][data-key="title"] [data-input]');
		await expect(title).toHaveValue(from);
		await title.fill(to);
		await page.click('[data-save]');
		await expect(page.locator('[data-toast="success"]')).toBeVisible();
	};
	try {
		await rename(original, renamed);
		await page.goto('/');
		await expect(page.locator('#services [data-carousel-card]', { hasText: renamed })).toHaveCount(1);
		await page.goto('/book-appointment');
		await expect(page.locator('select option', { hasText: renamed })).toHaveCount(1);
	} finally {
		await rename(renamed, original);
	}
	await page.goto('/');
	await expect(page.locator('#services [data-carousel-card]', { hasText: MARK })).toHaveCount(0);
});

test('in Bangla the carousel shows the Bangla names of the services', async ({ page }) => {
	await page.goto('/bn');
	const titles = await carouselTitles(page);
	expect(titles.length).toBeGreaterThanOrEqual(5);
	for (const title of titles) expect(title).toMatch(/[ঀ-৲৴-৿]/);
});
