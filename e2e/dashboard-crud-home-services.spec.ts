import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './sign-in';

/**
 * There is no separate "Home Services" list: the "My Services" carousel on the home page (and the booking form's service
 * list) shows the services of the Services page, so the doctor keeps one list. Every test cleans up after itself.
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page) {
	await signInAs(page, 'doctor');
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
