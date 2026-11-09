import { expect, test, type Page } from '@playwright/test';
import { FEE_PLANS } from '../src/lib/fees/content';
import { BLOG_POSTS } from '../src/lib/blog/content';
import { PATIENT_REVIEWS } from '../src/lib/reviews/content';
import { SERVICES_PAGE_CARDS } from '../src/lib/services-page/content';
import { DASHBOARD_NAV } from '../src/lib/dashboard/content';
import { SAMPLE_APPOINTMENTS, SAMPLE_MESSAGES, SAMPLE_PATIENTS } from '../src/lib/dashboard/sample';

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? 'Thomas@Clinic2026';

async function signIn(page: Page) {
	await page.goto('/login');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('dashboard pages', () => {
	test('every sidebar item opens its own page with a matching heading', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		for (const item of DASHBOARD_NAV.slice(1)) {
			await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: item.label }).click();
			await expect(page).toHaveURL(new RegExp(`${item.href}$`));
			await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText(item.label);
			await expect(
				page.locator('[data-dashboard-sidebar] [aria-current="page"]'),
				`${item.label} is highlighted`,
			).toHaveText(item.label);
		}
	});

	test('private pages are not reachable without signing in', async ({ page }) => {
		for (const item of DASHBOARD_NAV) {
			await page.goto(item.href!);
			await expect(page).toHaveURL(/\/login$/);
		}
	});

	test('appointments: status tabs and search filter the list', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/appointments');
		const rows = page.locator('[data-appointment-row]:visible');
		await expect(rows).toHaveCount(SAMPLE_APPOINTMENTS.length);

		const pending = SAMPLE_APPOINTMENTS.filter((a) => a.status === 'pending').length;
		await page.click('[data-filter-tab="pending"]');
		await expect(rows).toHaveCount(pending);

		await page.click('[data-filter-tab="all"]');
		await page.fill('[data-filter-search]', 'hypertension');
		await expect(rows).toHaveCount(1);
		await expect(rows.first()).toContainText('Robert Hayes');

		await page.fill('[data-filter-search]', 'zzzz-no-match');
		await expect(rows).toHaveCount(0);
		await expect(page.locator('[data-filter-empty]')).toBeVisible();
	});

	test('patients: search finds a patient by name or condition', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/patients');
		const rows = page.locator('[data-patient-record]:visible');
		await expect(rows).toHaveCount(SAMPLE_PATIENTS.length);
		await page.fill('[data-filter-search]', 'asthma');
		await expect(rows).toHaveCount(1);
		await expect(rows.first()).toContainText('Susan Myers');
	});

	test('services and fees come from the website content', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/services');
		await expect(page.locator('[data-service-row]')).toHaveCount(SERVICES_PAGE_CARDS.length);
		await expect(page.locator('[data-fee-plan]')).toHaveCount(FEE_PLANS.length);
		await expect(page.locator('[data-source-badge="site"]')).toBeVisible();
		const first = SERVICES_PAGE_CARDS[0]!;
		await expect(page.locator('[data-service-row] a').first()).toHaveAttribute('href', first.href);
	});

	test('website content lists every blog post with a link to it', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/content');
		const blog = page.locator('[data-content-group="blog"] [data-content-row]');
		await expect(blog).toHaveCount(BLOG_POSTS.length);
		await expect(blog.first().locator('a')).toHaveAttribute('href', BLOG_POSTS[0]!.href);
	});

	test('reviews show every patient review and the average rating', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/reviews');
		await expect(page.locator('[data-review-card]')).toHaveCount(PATIENT_REVIEWS.length);
		await expect(page.locator('[data-dashboard-stat]').nth(1)).toContainText('Average rating');
	});

	test('messages: tabs split contact, call-back and newsletter', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/messages');
		const rows = page.locator('[data-message-row]:visible');
		await expect(rows).toHaveCount(SAMPLE_MESSAGES.length);
		await page.click('[data-filter-tab="callback"]');
		await expect(rows).toHaveCount(SAMPLE_MESSAGES.filter((m) => m.source === 'callback').length);
	});

	test('settings shows the signed-in email and the clinic details', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		await expect(page.locator('[data-account-email]')).toHaveText(EMAIL);
		await expect(page.locator('[data-settings-clinic]')).toContainText('Medicine Specialist');
		await expect(page.locator('[data-settings-hours]')).toContainText('Monday-Friday');
	});

	test('long pages scroll normally (nothing is clipped) and never overflow sideways', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 700 });
		await signIn(page);
		for (const item of DASHBOARD_NAV.slice(1)) {
			await page.goto(item.href!);
			const { sideways, mainBottomVisible } = await page.evaluate(() => {
				window.scrollTo(0, document.documentElement.scrollHeight);
				const main = document.querySelector('#main')!.getBoundingClientRect();
				return {
					sideways: document.documentElement.scrollWidth > innerWidth,
					// After scrolling to the end, the bottom of the page content must be on screen.
					mainBottomVisible: main.bottom <= innerHeight + 1,
				};
			});
			expect(sideways, `${item.label} sideways`).toBe(false);
			expect(mainBottomVisible, `${item.label} reaches the bottom`).toBe(true);
		}
	});

	test('on a phone the pages stack and nothing overflows sideways', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await signIn(page);
		for (const item of DASHBOARD_NAV.slice(1)) {
			await page.goto(item.href!);
			const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
			expect(sideways, item.label).toBe(false);
		}
	});
});
