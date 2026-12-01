import { expect, test, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const PHONES = [
	{ name: 'Mobile L', width: 425 },
	{ name: 'Mobile M', width: 375 },
	{ name: 'Mobile S', width: 320 },
] as const;

async function openOverview(page: Page, width: number) {
	await page.setViewportSize({ width, height: 860 });
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
}

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
	a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const { name, width } of PHONES) {
	test.describe(`${name} (${width}px) overview`, () => {
		test('the doctor photo never covers the stat chips or their text', async ({ page }) => {
			await openOverview(page, width);
			const photo = await box(page, '[data-dashboard-hero-image]');
			const chips = page.locator('[data-stat-chip]');
			expect(await chips.count()).toBeGreaterThan(1);
			for (let i = 0; i < (await chips.count()); i++) {
				const chip = (await chips.nth(i).boundingBox())!;
				expect(overlaps(photo, chip), `chip ${i} vs photo`).toBe(false);
			}
		});

		test('the photo stays inside the hero card, and the heading sits snugly above it', async ({ page }) => {
			await openOverview(page, width);
			const hero = await box(page, '[data-dashboard-hero]');
			const photo = await box(page, '[data-dashboard-hero-image]');
			expect(photo.x).toBeGreaterThanOrEqual(hero.x - 1);
			expect(photo.x + photo.width).toBeLessThanOrEqual(hero.x + hero.width + 1);
			expect(photo.y).toBeGreaterThanOrEqual(hero.y - 1);
			expect(photo.y + photo.height).toBeLessThanOrEqual(hero.y + hero.height + 1);
			const heading = await box(page, '#overview-title');
			expect(hero.y - (heading.y + heading.height), 'gap under the heading').toBeLessThan(28);
		});

		test('chips are readable: their text fits, side by side, inside the card', async ({ page }) => {
			await openOverview(page, width);
			const hero = await box(page, '[data-dashboard-hero]');
			const chips = page.locator('[data-stat-chip]');
			const lefts = new Set<number>();
			for (let i = 0; i < (await chips.count()); i++) {
				const chip = (await chips.nth(i).boundingBox())!;
				expect(chip.x, `chip ${i} left`).toBeGreaterThanOrEqual(hero.x);
				expect(chip.x + chip.width, `chip ${i} right`).toBeLessThanOrEqual(hero.x + hero.width);
				lefts.add(Math.round(chip.y));
				const clipped = await chips.nth(i).evaluate((el) => [...el.querySelectorAll('*')].filter((child) => child.scrollWidth > child.clientWidth + 1).length);
				expect(clipped, `chip ${i} clipped text`).toBe(0);
			}
			expect(lefts.size, 'chips share one row').toBe(1);
		});

		test('the patient list has no big empty gap under its last row', async ({ page }) => {
			await openOverview(page, width);
			const gap = await page.evaluate(() => {
				const list = document.querySelector('[data-patient-rows]')!.getBoundingClientRect();
				const rows = [...document.querySelectorAll('[data-patient-row]')].filter((el) => (el as HTMLElement).offsetParent);
				const last = rows.at(-1)!.getBoundingClientRect();
				return list.bottom - last.bottom;
			});
			expect(gap, 'blank space under the last visible row').toBeLessThan(40);
		});

		test('every overview card fits the screen: no sideways scroll, nothing wider than the viewport', async ({ page }) => {
			await openOverview(page, width);
			expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
			const tooWide = await page.evaluate(() =>
				[...document.querySelectorAll('#main section, #main aside')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).length,
			);
			expect(tooWide).toBe(0);
		});

		test('the calendar, upcoming and consultation cards are fully readable', async ({ page }) => {
			await openOverview(page, width);
			for (const selector of ['[data-dashboard-calendar]', '[data-dashboard-upcoming]', '[data-consultation]', '[data-patient-list]']) {
				const card = await box(page, selector);
				expect(card.x, selector).toBeGreaterThanOrEqual(0);
				expect(card.x + card.width, selector).toBeLessThanOrEqual(width);
			}
			const cells = await page.locator('[data-dashboard-calendar] td span').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().right > innerWidth).length);
			expect(cells).toBe(0);
		});
	});
}

test('desktop keeps its tall hero: the photo rises above the card beside the heading', async ({ page }) => {
	await openOverview(page, 1440);
	const hero = await box(page, '[data-dashboard-hero]');
	const photo = await box(page, '[data-dashboard-hero-image]');
	expect(photo.y).toBeLessThan(hero.y - 20);
	const chips = page.locator('[data-stat-chip]');
	for (let i = 0; i < (await chips.count()); i++) expect(overlaps(photo, (await chips.nth(i).boundingBox())!)).toBe(false);
});

// On a laptop the sidebar leaves a narrow card: the greeting keeps to the left of the photo (the name on its own line),
// so the doctor's face never covers the name. The photo's own picture fills only its middle, so its left third is clear.
for (const width of [1440, 1280, 1024, 768, 640]) {
	test(`${width}px: the doctor's name in the greeting is never under the photo`, async ({ page }) => {
		await openOverview(page, width);
		const photo = await box(page, '[data-dashboard-hero-image]');
		const clearUntil = photo.x + photo.width * 0.3;
		const lines = await page.locator('[data-greeting-name]').evaluate((el) =>
			[...el.getClientRects()].map((rect) => ({ right: rect.right, bottom: rect.bottom })),
		);
		expect(lines.length).toBe(1);
		for (const line of lines) expect(line.right <= clearUntil || line.bottom <= photo.y).toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});
}
