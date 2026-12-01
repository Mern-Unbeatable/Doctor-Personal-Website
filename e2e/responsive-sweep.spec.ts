import { expect, test, type Page } from '@playwright/test';

/**
 * Every page, in both languages and for every role, at every width the brief names: no sideways scroll and nothing
 * sticking out past the right edge of the screen.
 */
const WIDTHS = [1920, 1440, 1024, 768, 425, 375, 320];
const HEIGHT = 900;

const PUBLIC = ['/', '/about', '/services', '/blog', '/case-study', '/areas-of-expertise', '/faq', '/contact', '/book-appointment', '/privacy', '/terms', '/services/general-medicine-consultation', '/blog/understanding-diabetes-early-signs-and-prevention', '/case-study/comprehensive-diabetes-management', '/areas-of-expertise/hypertension-management', '/no-such-page'];
const COLLECTIONS = ['blog', 'case-studies', 'services', 'featured-services', 'expertise', 'fees', 'chambers', 'reviews', 'faq', 'clinic', 'appointments', 'patients'];
const DOCTOR_PAGES = ['/dashboard', '/dashboard/patient-care', '/dashboard/finance', '/dashboard/compounders', '/dashboard/settings', '/dashboard/about', ...COLLECTIONS.map((name) => `/dashboard/${name}`)];

async function measure(page: Page) {
	return page.evaluate(() => {
		const width = document.documentElement.clientWidth;
		const sideways = document.documentElement.scrollWidth > width + 1;
		const outside: string[] = [];
		for (const el of document.body.querySelectorAll('*')) {
			const style = getComputedStyle(el);
			if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden') continue;
			const rect = el.getBoundingClientRect();
			if (rect.width === 0 || rect.height === 0) continue;
			if (rect.right > width + 1 && !el.closest('[class*="overflow-x-auto"], [class*="overflow-auto"], [class*="overflow-hidden"], table, [data-scroll], pre')) {
				outside.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className).slice(0, 50)} right=${Math.round(rect.right)}`);
			}
		}
		return { sideways, outside: outside.slice(0, 3) };
	});
}

async function settle(page: Page) {
	await page.waitForLoadState('load');
	await page.evaluate(() => document.fonts.ready);
}

async function check(page: Page, path: string, label: string) {
	const problems: string[] = [];
	for (const width of WIDTHS) {
		await page.setViewportSize({ width, height: HEIGHT });
		await settle(page);
		const result = await measure(page);
		if (result.sideways || result.outside.length) problems.push(`${label} ${path} @${width}: sideways=${result.sideways} ${result.outside.join(' | ')}`);
	}
	return problems;
}

async function phoneSignIn(page: Page, number: string, code = '123456') {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...code].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
}

test.describe('responsive sweep', () => {
	test.setTimeout(600_000);

	test('public pages, English and Bangla', async ({ page }) => {
		const problems: string[] = [];
		for (const path of PUBLIC) {
			for (const prefix of ['', '/bn']) {
				const address = prefix + (path === '/' && prefix ? '' : path);
				await page.goto(address);
				await page.evaluate(async () => {
					for (let y = 0; y < document.body.scrollHeight; y += 700) {
						window.scrollTo(0, y);
						await new Promise((resolve) => setTimeout(resolve, 20));
					}
					window.scrollTo(0, 0);
				});
				problems.push(...(await check(page, address, 'public')));
			}
		}
		expect(problems).toEqual([]);
	});

	test('login page and the doctor dashboard, every page', async ({ page }) => {
		const problems: string[] = [];
		await page.goto('/login');
		problems.push(...(await check(page, '/login', 'login')));
		await page.goto('/login?method=email');
		problems.push(...(await check(page, '/login?method=email', 'login')));
		await page.goto('/login?lang=bn');
		problems.push(...(await check(page, '/login?lang=bn', 'login')));
		await page.setViewportSize({ width: 1440, height: HEIGHT });
		await phoneSignIn(page, '01680092066');
		await expect(page).toHaveURL(/\/dashboard$/);
		for (const path of DOCTOR_PAGES) {
			await page.goto(path);
			await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0).catch(() => {});
			problems.push(...(await check(page, path, 'doctor')));
		}
		expect(problems).toEqual([]);
	});

	test('compounder dashboard', async ({ page }) => {
		const problems: string[] = [];
		await phoneSignIn(page, '01771771916');
		await expect(page).toHaveURL(/\/dashboard$/);
		for (const path of ['/dashboard', '/dashboard/appointments', '/dashboard/patients', '/dashboard/patient-care', '/dashboard/settings']) {
			await page.goto(path);
			await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0).catch(() => {});
			problems.push(...(await check(page, path, 'compounder')));
		}
		expect(problems).toEqual([]);
	});

	test('patient dashboard, English and Bangla, every tab', async ({ page }) => {
		const problems: string[] = [];
		for (const lang of ['', '?lang=bn']) {
			await page.setViewportSize({ width: 1440, height: HEIGHT });
			await page.goto('/login' + lang);
			await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
			await page.locator('[data-phone-input]').fill('01680092067');
			await page.locator('[data-phone-submit]').click();
			for (const [index, digit] of [...'123456'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
			await page.locator('[data-otp-verify]').click();
			await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
			for (const id of ['overview', 'documents', 'notifications', 'messages']) {
				for (const width of WIDTHS) {
					await page.setViewportSize({ width, height: HEIGHT });
					const nav = page.locator(`[data-portal-nav="${id}"]`).first();
					// below the large breakpoint the menu is a drawer, opened with the Menu button in the bar at the top
					// below the large breakpoint an open chat fills the screen (also when the window shrinks): its arrow goes back first
					const back = page.locator('[data-portal-section="messages"] [data-thread-back]');
					if (width < 1024 && (await back.isVisible())) await back.click();
					if (width < 1024) await page.locator('[data-portal-menu-toggle]').click();
					await nav.click();
					await settle(page);
					const result = await measure(page);
					if (result.sideways || result.outside.length) problems.push(`patient${lang} ${id} @${width}: sideways=${result.sideways} ${result.outside.join(' | ')}`);
				}
			}
		}
		expect(problems).toEqual([]);
	});
});
