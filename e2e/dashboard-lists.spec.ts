import { expect, test, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const PAGE_SIZE = 6;

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

/** Opens a list and waits until its scripts (filter + pagination) are running. */
async function openList(page: Page, name: string) {
	await page.goto(`/dashboard/${name}`);
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
}

const cards = (page: Page) => page.locator('[data-record-row]');
const visibleCards = (page: Page) => page.locator('[data-record-row]:visible');
const summary = (page: Page) => page.locator('[data-filter-count]');
const pager = (page: Page) => page.locator('[data-pager]');

const LISTS = ['appointments', 'patients', 'blog', 'case-studies', 'services', 'featured-services', 'expertise', 'fees', 'reviews', 'faq'];
const CARD_WIDTHS = [320, 375, 425, 768] as const; // Mobile S, M, L and Tablet
const TABLE_WIDTHS = [1020, 1440] as const; // Laptop and Laptop L

const display = (page: Page, selector: string) =>
	page.locator(selector).first().evaluate((el) => getComputedStyle(el).display);

test.describe('tablet and phone: each record is a card', () => {
	for (const width of CARD_WIDTHS) {
		test(`${width}px: every list shows cards with the title, labelled details and actions`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await signIn(page);
			for (const name of LISTS) {
				await openList(page, name);
				expect(await display(page, '#main table'), name + ' table').toBe('block');
				expect(await display(page, '[data-record-row]'), name + ' row').toBe('grid');
				// The column headings are only for screen readers here.
				expect((await page.locator('#main thead').boundingBox())!.width, name + ' header hidden').toBeLessThanOrEqual(1);
				const first = cards(page).first();
				await expect(first.locator('[data-record-title]'), name).toBeVisible();
				await expect(first.locator('[data-edit]')).toBeVisible();
				await expect(first.locator('[data-edit]')).toContainText('Edit');
				await expect(first.locator('[data-delete]')).toBeVisible();
				expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), name + ' sideways').toBe(false);
			}
		});
	}

	test('a card labels each detail, so nothing is a bare number or date', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 900 });
		await signIn(page);
		await openList(page, 'appointments');
		const labels = await cards(page).first().locator('td[data-label]').evaluateAll((cells) =>
			cells.map((cell) => ({ label: cell.getAttribute('data-label'), shown: getComputedStyle(cell, '::before').content })),
		);
		const byLabel = Object.fromEntries(labels.map((l) => [l.label, l.shown]));
		for (const label of ['Service', 'Date', 'Time']) expect(byLabel[label], label).toBe('"' + label + '"');
		await expect(cards(page).first().locator('[data-status-badge]')).toBeVisible();
	});

	test('cards sit in one column on a phone and two on a tablet, inside the screen', async ({ page }) => {
		await signIn(page);
		const columns = () =>
			page.evaluate(() => new Set([...document.querySelectorAll('[data-record-row]')].filter((el) => (el as HTMLElement).offsetParent).map((el) => Math.round(el.getBoundingClientRect().left))).size);
		for (const [width, expected] of [
			[320, 1],
			[375, 1],
			[425, 1],
			[768, 2],
		] as const) {
			await page.setViewportSize({ width, height: 900 });
			await openList(page, 'appointments');
			expect(await columns(), width + 'px columns').toBe(expected);
			const box = (await visibleCards(page).first().boundingBox())!;
			expect(box.x + box.width, width + 'px card inside screen').toBeLessThanOrEqual(width);
		}
	});
});

test.describe('laptop and desktop: a normal table, as before', () => {
	for (const width of TABLE_WIDTHS) {
		test(`${width}px: every list is a table with column headings and compact icon actions`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await signIn(page);
			for (const name of LISTS) {
				await openList(page, name);
				// These tables have the most columns, so they stay cards until 1280px (they do not fit before that).
				if (['patients', 'fees', 'videos'].includes(name) && width < 1280) {
					expect(await display(page, '[data-record-row]'), name + ' cards').not.toBe('table-row');
					expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), name + ' sideways').toBe(false);
					continue;
				}
				expect(await display(page, '#main table'), name + ' table').toBe('table');
				expect(await display(page, '[data-record-row]'), name + ' row').toBe('table-row');
				await expect(page.locator('#main thead th').first(), name + ' heading').toBeVisible();
				expect(await page.locator('#main thead th').count()).toBeGreaterThan(2);
				const edit = (await cards(page).first().locator('[data-edit]').boundingBox())!;
				expect(edit.width, name + ' icon-sized Edit').toBeLessThanOrEqual(40);
				// Rows line up in columns: every visible row starts at the same x.
				const lefts = await page.evaluate(() => new Set([...document.querySelectorAll('[data-record-row]')].filter((el) => (el as HTMLElement).offsetParent).map((el) => Math.round(el.getBoundingClientRect().left))).size);
				expect(lefts, name + ' aligned rows').toBe(1);
				expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), name + ' sideways').toBe(false);
			}
		});
	}

	test('every cell sits under its own heading (same left edge as the heading above it)', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		for (const name of ['appointments', 'patients', 'services', 'fees', 'reviews']) {
			await openList(page, name);
			const mismatches = await page.evaluate(() => {
				const heads = [...document.querySelectorAll('#main thead th')].map((th) => th.getBoundingClientRect().left);
				const out: string[] = [];
				for (const row of document.querySelectorAll('[data-record-row]:not([hidden])')) {
					[...row.children].forEach((cell, index) => {
						const left = cell.getBoundingClientRect().left;
						if (Math.abs(left - heads[index]!) > 1) out.push(`col ${index}: cell ${Math.round(left)} vs heading ${Math.round(heads[index]!)}`);
					});
				}
				return out;
			});
			expect(mismatches, name).toEqual([]);
		}
	});

	test('in the table, Status comes in the same order as the column headings say', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		await openList(page, 'appointments');
		const headings = (await page.locator('#main thead th').allInnerTexts()).map((t) => t.trim().toUpperCase());
		const statusColumn = headings.indexOf('STATUS');
		const badgeColumn = await cards(page).first().evaluate((row) => [...row.children].findIndex((cell) => cell.querySelector('[data-status-badge]')));
		expect(badgeColumn).toBe(statusColumn);
	});

	test('in the card layout the status badge comes right under the title, before the details', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 900 });
		await signIn(page);
		await openList(page, 'appointments');
		const positions = await cards(page).first().evaluate((row) => {
			const y = (el: Element | null) => el!.getBoundingClientRect().top;
			return {
				title: y(row.querySelector('[data-record-title]')),
				badge: y(row.querySelector('[data-status-badge]')),
				service: y(row.querySelector('td[data-label="Service"]')),
				actions: y(row.querySelector('[data-edit]')),
			};
		});
		expect(positions.title).toBeLessThan(positions.badge);
		expect(positions.badge).toBeLessThan(positions.service);
		expect(positions.service).toBeLessThan(positions.actions);
	});

	test('the heading cells match the columns: appointments has Patient, Service, Date, Time and Status', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		await openList(page, 'appointments');
		const headings = (await page.locator('#main thead th').allInnerTexts()).map((t) => t.trim());
		expect(headings).toEqual(['PATIENT', 'SERVICE', 'DATE', 'TIME', 'STATUS', 'ACTIONS']);
	});
});

test.describe('both layouts', () => {
	test('the private-records note is gone', async ({ page }) => {
		await signIn(page);
		for (const name of ['patients', 'appointments']) {
			await openList(page, name);
			await expect(page.getByText('Stored only on this computer')).toHaveCount(0);
			await expect(page.getByText('never committed to git')).toHaveCount(0);
		}
	});

	test('the table keeps its semantics for screen readers in the card layout too', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 900 });
		await signIn(page);
		await openList(page, 'blog');
		await expect(page.getByRole('table')).toHaveCount(1);
		expect(await page.getByRole('row').count()).toBeGreaterThan(2);
		expect(await page.getByRole('columnheader').count()).toBeGreaterThan(2);
		expect(await page.getByRole('cell').count()).toBeGreaterThan(5);
	});
});

test.describe('pagination', () => {
	test('shows six cards per page with a summary and page buttons', async ({ page }) => {
		await signIn(page);
		await openList(page, 'appointments');
		const total = await cards(page).count();
		expect(total, 'demo data has more than one page').toBeGreaterThan(PAGE_SIZE);
		await expect(visibleCards(page)).toHaveCount(PAGE_SIZE);
		await expect(summary(page)).toHaveText(`Showing 1 - ${PAGE_SIZE} of ${total}`);
		await expect(pager(page)).toBeVisible();
		const nav = page.getByRole('navigation', { name: 'Pagination' });
		await expect(nav).toBeVisible();
		await expect(nav.getByRole('button', { name: 'Previous page' })).toBeDisabled();
		await expect(nav.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
		await expect(nav.getByRole('button', { name: 'Next page' })).toBeEnabled();
	});

	test('the current page button is filled and readable, the others are plain', async ({ page }) => {
		await signIn(page);
		await openList(page, 'appointments');
		const nav = page.getByRole('navigation', { name: 'Pagination' });
		// Browsers report modern colours as oklch(), so read the real RGB by painting one pixel.
		const paint = (button: ReturnType<typeof nav.getByRole>) =>
			button.evaluate((el) => {
				const rgba = (color: string) => {
					const canvas = document.createElement('canvas');
					canvas.width = canvas.height = 1;
					const context = canvas.getContext('2d')!;
					context.fillStyle = color;
					context.fillRect(0, 0, 1, 1);
					return [...context.getImageData(0, 0, 1, 1).data];
				};
				const style = getComputedStyle(el);
				return { text: rgba(style.color), background: rgba(style.backgroundColor) };
			});
		const luminance = ([r, g, b]: number[]) => (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255;

		const current = await paint(nav.getByRole('button', { name: 'Page 1' }));
		expect(current.background[3], 'filled').toBeGreaterThan(200);
		expect(luminance(current.background), 'dark fill').toBeLessThan(0.45);
		expect(luminance(current.text), 'light number').toBeGreaterThan(0.8);

		const other = await paint(nav.getByRole('button', { name: 'Page 2' }));
		expect(other.background[3], 'not filled').toBe(0);
		expect(luminance(other.text), 'dark number').toBeLessThan(0.3);
	});

	test('Next, Previous and the numbers move between pages', async ({ page }) => {
		await signIn(page);
		await openList(page, 'appointments');
		const total = await cards(page).count();
		const lastPage = Math.ceil(total / PAGE_SIZE);
		const nav = page.getByRole('navigation', { name: 'Pagination' });
		const firstTitle = await visibleCards(page).first().locator('[data-record-title]').innerText();

		await nav.getByRole('button', { name: 'Next page' }).click();
		await expect(summary(page)).toHaveText(`Showing ${PAGE_SIZE + 1} - ${Math.min(total, PAGE_SIZE * 2)} of ${total}`);
		await expect(visibleCards(page)).toHaveCount(Math.min(PAGE_SIZE, total - PAGE_SIZE));
		await expect(visibleCards(page).first().locator('[data-record-title]')).not.toHaveText(firstTitle);
		await expect(nav.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
		await expect(nav.getByRole('button', { name: 'Previous page' })).toBeEnabled();

		await nav.getByRole('button', { name: `Page ${lastPage}` }).click();
		await expect(nav.getByRole('button', { name: 'Next page' })).toBeDisabled();

		await nav.getByRole('button', { name: 'Previous page' }).click();
		await nav.getByRole('button', { name: 'Page 1' }).click();
		await expect(summary(page)).toHaveText(`Showing 1 - ${PAGE_SIZE} of ${total}`);
		await expect(visibleCards(page).first().locator('[data-record-title]')).toHaveText(firstTitle);
	});

	test('searching or choosing a status tab returns to page 1 and counts only the matches', async ({ page }) => {
		await signIn(page);
		await openList(page, 'appointments');
		const nav = page.getByRole('navigation', { name: 'Pagination' });
		await nav.getByRole('button', { name: 'Next page' }).click();
		await expect(nav.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');

		const pendingTab = page.locator('[data-filter-tab="pending"]');
		const pending = Number((await pendingTab.innerText()).replace(/\D/g, ''));
		await pendingTab.click();
		await expect(summary(page)).toHaveText(`Showing 1 - ${pending} of ${pending}`);
		await expect(visibleCards(page)).toHaveCount(pending);
		await expect(pager(page)).toBeHidden(); // one page only: no pager

		await page.click('[data-filter-tab="all"]');
		await expect(pager(page)).toBeVisible();
		await page.fill('[data-filter-search]', 'zzzz-no-match');
		await expect(visibleCards(page)).toHaveCount(0);
		await expect(page.locator('[data-filter-empty]')).toBeVisible();
		await expect(pager(page)).toBeHidden();
		await expect(summary(page)).toHaveText('');

		await page.fill('[data-filter-search]', '');
		await expect(summary(page)).toContainText(`Showing 1 - ${PAGE_SIZE}`);
	});

	test('a list that fits on one page has no pager and shows everything', async ({ page }) => {
		await signIn(page);
		await openList(page, 'fees');
		const total = await cards(page).count();
		expect(total).toBeLessThanOrEqual(PAGE_SIZE);
		await expect(visibleCards(page)).toHaveCount(total);
		await expect(pager(page)).toBeHidden();
	});

	test('the pager fits a narrow phone and every button has a name', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 700 });
		await signIn(page);
		await openList(page, 'appointments');
		expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
		const unnamed = await pager(page).locator('button').evaluateAll((buttons) => buttons.filter((b) => !(b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).length);
		expect(unnamed).toBe(0);
		const box = (await pager(page).boundingBox())!;
		expect(box.x + box.width).toBeLessThanOrEqual(320);
	});

	test('changing page scrolls the list back into view', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 700 });
		await signIn(page);
		await openList(page, 'appointments');
		await pager(page).scrollIntoViewIfNeeded();
		await page.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: 'Next page' }).click();
		await expect.poll(async () => (await visibleCards(page).first().boundingBox())!.y).toBeGreaterThanOrEqual(0);
		await expect.poll(async () => (await visibleCards(page).first().boundingBox())!.y).toBeLessThan(700);
	});
});
