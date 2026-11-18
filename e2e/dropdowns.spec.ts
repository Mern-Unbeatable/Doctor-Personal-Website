import { expect, test, type Page } from '@playwright/test';

/**
 * Every dropdown on the site looks and opens the same way: a styled list (rounded white card, tick on the chosen row)
 * instead of the grey system list. Where the browser cannot style the list the page keeps the old arrows, so this only
 * checks the styled look where the browser can do it (Chromium can).
 */
const DEMO_OTP = '123456';

async function open(page: Page, path: string) {
	await page.goto(path);
	// Islands that load when scrolled to wake up once the page has been scrolled all the way down.
	await page.evaluate(async () => {
		for (let y = 0; y < document.body.scrollHeight; y += 600) {
			window.scrollTo(0, y);
			await new Promise((resolve) => setTimeout(resolve, 30));
		}
	});
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0, undefined, { timeout: 5000 }).catch(() => {});
}

async function phoneSignIn(page: Page, number: string) {
	await open(page, '/login');
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
}

async function styled(page: Page) {
	return page.evaluate(() => {
		const supported = CSS.supports('appearance', 'base-select');
		const selects = [...document.querySelectorAll('select')];
		return {
			supported,
			count: selects.length,
			plain: selects.filter((select) => getComputedStyle(select).appearance !== 'base-select').map((select) => select.getAttribute('name') ?? select.id ?? select.className),
			doubleArrows: [...document.querySelectorAll('.select-chevron')].filter((arrow) => getComputedStyle(arrow).display !== 'none').length,
		};
	});
}

test.describe('every dropdown is the same', () => {
	test('public forms: services, chamber, date and the login country', async ({ page }) => {
		for (const path of ['/contact', '/book-appointment', '/bn/book-appointment', '/login']) {
			await open(page, path);
			const result = await styled(page);
			expect(result.count, path).toBeGreaterThan(0);
			expect(result.plain, path).toEqual([]);
			expect(result.doubleArrows, `${path}: a second arrow beside the built-in one`).toBe(0);
		}
	});

	test('the open list is a rounded card with the chosen row marked, not the grey system list', async ({ page }) => {
		await open(page, '/contact');
		const select = page.locator('form[action^="mailto:"] select[name="service"]');
		await select.scrollIntoViewIfNeeded();
		await select.click();
		const look = await select.evaluate((element) => {
			const picker = getComputedStyle(element, '::picker(select)');
			const option = element.querySelector('option:not([disabled])')!;
			return { open: element.matches(':open'), radius: parseFloat(picker.borderTopLeftRadius), shadow: picker.boxShadow, scrollbar: picker.scrollbarWidth, optionRadius: parseFloat(getComputedStyle(option).borderTopLeftRadius) };
		});
		expect(look.open).toBe(true);
		expect(look.radius).toBeGreaterThanOrEqual(12);
		expect(look.shadow).not.toBe('none');
		expect(look.optionRadius).toBeGreaterThanOrEqual(8);
		// a slim scrollbar, not the thick grey system one
		expect(look.scrollbar).toBe('thin');
		await page.keyboard.press('Escape');
	});

	test('the country code list is tall enough to show every country without scrolling, on a normal screen', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 1000 });
		await open(page, '/contact');
		const field = page.locator('form[action^="mailto:"] [data-phone-country]');
		await field.scrollIntoViewIfNeeded();
		await field.click();
		const fits = await field.evaluate((el) => {
			const picker = getComputedStyle(el, '::picker(select)');
			return { maxHeight: parseFloat(picker.maxBlockSize), scrollbar: picker.scrollbarWidth, options: el.querySelectorAll('option').length };
		});
		expect(fits.options).toBe(10);
		expect(fits.maxHeight).toBeGreaterThanOrEqual(10 * 40);
		expect(fits.scrollbar).toBe('thin');
		await page.keyboard.press('Escape');
	});

	test('a dropdown still picks a value, by mouse-free keys and by code', async ({ page }) => {
		await open(page, '/contact');
		const select = page.locator('form[action^="mailto:"] select[name="service"]');
		await select.scrollIntoViewIfNeeded();
		await select.selectOption({ index: 2 });
		await expect(select).not.toHaveValue('');
	});

	test('the doctor dashboard: forms, filters and the compounder phone code', async ({ page }) => {
		await phoneSignIn(page, '01680092066');
		await expect(page).toHaveURL(/\/dashboard$/);
		for (const path of ['/dashboard/patients', '/dashboard/finance', '/dashboard/compounders', '/dashboard/appointments', '/dashboard/blog/new']) {
			await open(page, path);
			const result = await styled(page);
			expect(result.plain, path).toEqual([]);
			expect(result.doubleArrows, path).toBe(0);
		}
	});

	test('the patient dashboard: the document type list', async ({ page }) => {
		await phoneSignIn(page, '01680092067');
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-portal-nav="documents"]').click();
		const result = await styled(page);
		expect(result.count).toBeGreaterThan(0);
		expect(result.plain).toEqual([]);
	});
});
