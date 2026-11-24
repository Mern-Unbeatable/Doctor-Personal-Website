import { expect, test } from '@playwright/test';

/**
 * The doctor dashboard sidebar uses the height of the window: the menu is compact on a short window (no scrolling) and
 * airy on a tall one (no big empty space between the last menu item and Log out).
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const HEIGHTS = [800, 900, 960, 1080, 1200];
const MAX_EMPTY_SPACE = 90;
/** The menu has 22 items (Messages was added), so on an 800px window each one is about 26px: still no scrolling. */
const MIN_ITEM_HEIGHT = 26;

test('the menu fills the sidebar at every window height: no scrolling, no big empty gap, and room to breathe', async ({ page }) => {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);

	let previousItem = 0;
	for (const height of HEIGHTS) {
		await page.setViewportSize({ width: 1440, height });
		await page.goto('/dashboard/appointments');
		const result = await page.evaluate(() => {
			const nav = document.querySelector('[data-dashboard-sidebar] [data-dashboard-nav]') as HTMLElement;
			const items = [...nav.querySelectorAll<HTMLElement>('[data-dashboard-nav-item]')];
			const last = items.at(-1)!.getBoundingClientRect();
			const logout = document.querySelector('[data-dashboard-sidebar] [data-logout]')!.getBoundingClientRect();
			return {
				scrolls: nav.scrollHeight > nav.clientHeight + 1,
				itemHeight: items[1]!.getBoundingClientRect().height,
				emptySpace: logout.top - last.bottom,
				logoutBottom: logout.bottom,
			};
		});
		expect(result.scrolls, `${height}px: the menu scrolls`).toBe(false);
		expect(result.emptySpace, `${height}px: empty space above Log out`).toBeLessThanOrEqual(MAX_EMPTY_SPACE);
		expect(result.itemHeight, `${height}px: item height`).toBeGreaterThanOrEqual(MIN_ITEM_HEIGHT);
		expect(result.logoutBottom, `${height}px: Log out inside the window`).toBeLessThanOrEqual(height);
		// a taller window never makes the items smaller
		expect(result.itemHeight, `${height}px: item height does not shrink`).toBeGreaterThanOrEqual(previousItem - 0.5);
		previousItem = result.itemHeight;
	}
});

test('on a tall window the items are clearly roomier than on a short one', async ({ page }) => {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	const itemHeightAt = async (height: number) => {
		await page.setViewportSize({ width: 1440, height });
		await page.goto('/dashboard/appointments');
		return page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-dashboard-nav-item]')[1]!.getBoundingClientRect().height);
	};
	const short = await itemHeightAt(800);
	const tall = await itemHeightAt(1080);
	expect(tall - short).toBeGreaterThanOrEqual(9);
});
