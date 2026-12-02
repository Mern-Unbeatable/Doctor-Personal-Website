import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Home page: the two consultation fees (offline with its chambers, online video), the Offline | Online package toggle,
 * and the video cards under the blog list. The data is sample data kept in the front end for now.
 */
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function openHome(page: Page, path = '/') {
	await page.goto(path);
	// only the toggle matters here (the booking form below is hydrated later, when it scrolls into view)
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr][component-url*="PackageToggle"]').length === 0);
}

/** The plan names of a list, read the same way whether the list is shown or hidden. */
const names = (list: Locator) => list.locator('h3').evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''));
const tab = (page: Page, category: 'offline' | 'online') => page.locator(`#fees [data-package-tab="${category}"]`);
const panel = (page: Page, category: 'offline' | 'online') => page.locator(`#fees [data-package-panel="${category}"]`);

test.describe('fees section', () => {
	test('has no separate Offline / Online consultation cards: the packages carry the prices', async ({ page }) => {
		await openHome(page);
		await expect(page.locator('#fees [data-consultation-fee]')).toHaveCount(0);
		await expect(page.locator('#fees [data-consultation-chamber]')).toHaveCount(0);
		await expect(page.locator('#fees').getByText('In person at the chamber')).toHaveCount(0);
		await expect(page.locator('#fees [data-package-tabs]')).toBeVisible();
		await expect(page.locator('#fees h3', { hasText: /^Packages$/ })).toHaveCount(0);
	});

	test('the toggle sits close under the subtitle and is centred, at every width', async ({ page }) => {
		for (const width of [1440, 1024, 768, 425, 375, 320]) {
			await page.setViewportSize({ width, height: 900 });
			await openHome(page);
			const gap = await page.evaluate(() => {
				const subtitle = document.querySelector('#fees [data-fees-subtitle]')!.getBoundingClientRect();
				const toggle = document.querySelector('#fees [data-package-tabs]')!.getBoundingClientRect();
				const section = document.querySelector('#fees')!.getBoundingClientRect();
				return { gap: toggle.top - subtitle.bottom, offCentre: Math.abs(toggle.left + toggle.width / 2 - (section.left + section.width / 2)) };
			});
			expect(gap.gap, `${width}px: toggle close under the subtitle`).toBeGreaterThanOrEqual(20);
			expect(gap.gap, `${width}px: toggle close under the subtitle`).toBeLessThanOrEqual(64);
			expect(gap.offCentre, `${width}px: toggle centred`).toBeLessThanOrEqual(2);
		}
	});
});

test.describe('Offline | Online package toggle', () => {
	test('Offline is selected first and shows only the offline packages', async ({ page }) => {
		await openHome(page);
		await expect(page.locator('#fees [data-package-tabs]')).toHaveAttribute('role', 'tablist');
		await expect(tab(page, 'offline')).toHaveAttribute('aria-selected', 'true');
		await expect(tab(page, 'online')).toHaveAttribute('aria-selected', 'false');
		await expect(panel(page, 'offline')).toBeVisible();
		await expect(panel(page, 'online')).toBeHidden();
		await expect(panel(page, 'offline').locator('[data-fee-card]')).toHaveCount(3);
	});

	test('choosing Online swaps the packages without reloading, and Offline brings the first ones back', async ({ page }) => {
		await openHome(page);
		await page.evaluate(() => ((window as unknown as { __marker: string }).__marker = 'same page'));
		const offlineNames = await names(panel(page, 'offline'));

		await tab(page, 'online').click();
		await expect(tab(page, 'online')).toHaveAttribute('aria-selected', 'true');
		await expect(tab(page, 'offline')).toHaveAttribute('aria-selected', 'false');
		await expect(panel(page, 'online')).toBeVisible();
		await expect(panel(page, 'offline')).toBeHidden();
		const onlineNames = await names(panel(page, 'online'));
		expect(onlineNames.length).toBeGreaterThanOrEqual(3);
		for (const name of onlineNames) expect(offlineNames).not.toContain(name);

		await tab(page, 'offline').click();
		await expect(panel(page, 'offline')).toBeVisible();
		await expect(panel(page, 'online')).toBeHidden();
		expect(await names(panel(page, 'offline'))).toEqual(offlineNames);
		expect(await page.evaluate(() => (window as unknown as { __marker: string }).__marker)).toBe('same page');
	});

	test('the arrow keys move between the two options', async ({ page }) => {
		await openHome(page);
		await tab(page, 'offline').focus();
		await page.keyboard.press('ArrowRight');
		await expect(tab(page, 'online')).toHaveAttribute('aria-selected', 'true');
		await expect(tab(page, 'online')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(tab(page, 'offline')).toHaveAttribute('aria-selected', 'true');
	});

	test('the toggle is a centred pill with the active option filled', async ({ page }) => {
		await openHome(page);
		const group = (await page.locator('#fees [data-package-tabs]').boundingBox())!;
		const section = (await page.locator('#fees').boundingBox())!;
		expect(Math.abs(group.x + group.width / 2 - (section.x + section.width / 2))).toBeLessThan(2);
		const radius = await page.locator('#fees [data-package-tabs]').evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
		expect(radius).toBeGreaterThan(group.height / 2 - 1);
		const active = await tab(page, 'offline').evaluate((el) => getComputedStyle(el).backgroundColor);
		const idle = await tab(page, 'online').evaluate((el) => getComputedStyle(el).backgroundColor);
		expect(active).not.toBe(idle);
	});

	test('in Bangla the options and the package cards are Bangla', async ({ page }) => {
		await openHome(page, '/bn');
		await expect(tab(page, 'offline')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(tab(page, 'online')).toHaveText(/[ঀ-৲৴-৿]/);
		await tab(page, 'online').click();
		await expect(panel(page, 'online').locator('h3').first()).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('videos under the blog list', () => {
	test('the video cards sit below the Show More button and open YouTube in a new tab', async ({ page }) => {
		await openHome(page, '/blog');
		const showMore = (await page.locator('[data-blog-show-more]').boundingBox())!;
		const videos = page.locator('[data-blog-videos]');
		await expect(videos).toBeVisible();
		expect((await videos.boundingBox())!.y).toBeGreaterThan(showMore.y + showMore.height);

		const cards = videos.locator('[data-video-card]');
		expect(await cards.count()).toBeGreaterThanOrEqual(3);
		for (const card of await cards.all()) {
			await expect(card).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
			await expect(card).toHaveAttribute('target', '_blank');
			await expect(card).toHaveAttribute('rel', /noopener/);
			await expect(card.locator('[data-video-play]')).toBeVisible();
			await expect(card.locator('img')).toHaveAttribute('alt', /.+/);
			expect((await card.innerText()).trim().length).toBeGreaterThan(3);
		}
	});

	test('in Bangla the section heading and the play label are Bangla', async ({ page }) => {
		await openHome(page, '/bn/blog');
		await expect(page.locator('[data-blog-videos] h2')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(page.locator('[data-video-card]').first()).toHaveAttribute('aria-label', /[ঀ-৲৴-৿]/);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: no sideways scroll, in English and Bangla`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			for (const path of ['/', '/bn', '/blog', '/bn/blog']) {
				await openHome(page, path);
				await page.evaluate(() => document.fonts.ready);
				if (path.endsWith('/') || path === '/bn') await tab(page, 'online').click();
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
			}
		});
	}
});
