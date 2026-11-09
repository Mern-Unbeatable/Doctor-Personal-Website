import { expect, test, type Page } from '@playwright/test';
import { DASHBOARD_NAV } from '../src/lib/dashboard/content';
import { ADMIN_CONFIGS } from '../src/lib/dashboard/admin-config';

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'dr.thomas@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? 'Thomas@Clinic2026';

async function signIn(page: Page) {
	await page.goto('/login');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const labelFor = (href: string) => ADMIN_CONFIGS.find((c) => `/dashboard/${c.name}` === href)?.label ?? 'Settings';

test.describe('dashboard pages', () => {
	test('every sidebar item opens its own page with the right heading and is highlighted', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		for (const item of DASHBOARD_NAV.slice(1)) {
			await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: item.label, exact: true }).click();
			await expect(page).toHaveURL(new RegExp(`${item.href}$`));
			await expect(page.locator('[data-dashboard-page-header] h1'), item.label).toHaveText(labelFor(item.href));
			await expect(page.locator('[data-dashboard-sidebar] [aria-current="page"]'), `${item.label} highlighted`).toHaveText(item.label);
		}
	});

	test('the whole menu, down to Settings and Log out, fits without scrolling on windows 800px tall or more', async ({ page }) => {
		await signIn(page);
		for (const height of [800, 900, 1080]) {
			await page.setViewportSize({ width: 1440, height });
			await page.goto('/dashboard/appointments');
			const result = await page.evaluate(() => {
				const nav = document.querySelector('[data-dashboard-sidebar] [data-dashboard-nav]')!;
				const settings = document.querySelector<HTMLElement>('[data-dashboard-sidebar] [data-dashboard-nav-item][title="Settings"]')!;
				const logout = document.querySelector('[data-dashboard-sidebar] [data-logout]')!.getBoundingClientRect();
				return {
					scrolls: nav.scrollHeight > nav.clientHeight,
					settingsBottom: settings.getBoundingClientRect().bottom,
					logoutBottom: logout.bottom,
					avatar: Math.round(document.querySelector('[data-dashboard-avatar]')!.getBoundingClientRect().width),
					avatarTop: Math.round(document.querySelector('[data-dashboard-avatar]')!.getBoundingClientRect().top),
					viewport: innerHeight,
				};
			});
			expect(result.scrolls, `${height}px: menu scrolls`).toBe(false);
			expect(result.settingsBottom, `${height}px: Settings visible`).toBeLessThanOrEqual(result.viewport);
			expect(result.logoutBottom, `${height}px: Log out visible`).toBeLessThanOrEqual(result.viewport);
			// The photo is the full round portrait, kept right at the top of the sidebar.
			expect(result.avatar).toBe(80);
			expect(result.avatarTop, `${height}px: photo near the top`).toBeLessThanOrEqual(20);
		}
	});

	test('moving between pages never moves the sidebar: every icon, label and photo stays put', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		const geometry = () =>
			page.evaluate(() =>
				[...document.querySelectorAll('[data-dashboard-sidebar] [data-dashboard-avatar], [data-dashboard-sidebar] [data-dashboard-nav-item], [data-dashboard-sidebar] [data-logout], [data-dashboard-sidebar] [data-sidebar-toggle]')].map((el) => {
					const r = el.getBoundingClientRect();
					return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
				}),
			);
		await page.goto('/dashboard');
		const baseline = await geometry();
		expect(baseline.length).toBeGreaterThan(12);
		for (const href of ['/dashboard/appointments', '/dashboard/blog', '/dashboard/fees/basic', '/dashboard/settings', '/dashboard/blog/new']) {
			await page.goto(href);
			expect(await geometry(), href).toEqual(baseline);
		}
	});

	test('on a short window the menu scrolls inside itself and remembers where it was between pages', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 600 });
		await signIn(page);
		const nav = page.locator('[data-dashboard-sidebar] [data-dashboard-nav]');
		await page.evaluate(() => {
			const el = document.querySelector('[data-dashboard-sidebar] [data-dashboard-nav]')!;
			el.scrollTop = el.scrollHeight;
		});
		const before = await nav.evaluate((el) => Math.round(el.scrollTop));
		expect(before).toBeGreaterThan(0);
		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'Settings', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/settings$/);
		await expect.poll(() => nav.evaluate((el) => Math.round(el.scrollTop))).toBeGreaterThan(0);
	});

	test('every control has a name for screen readers, ids are unique, and there is one main heading', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		const pages = [...DASHBOARD_NAV.map((item) => item.href), '/dashboard/blog/new', '/dashboard/blog/diabetes-prevention', '/dashboard/appointments/new', '/dashboard/fees/basic'];
		for (const href of pages) {
			await page.goto(href);
			const problems = await page.evaluate(() => {
				const out: string[] = [];
				const visible = (el: Element) => !!(el as HTMLElement).offsetParent || getComputedStyle(el).position === 'fixed';
				const named = (el: Element) =>
					(el.getAttribute('aria-label') ?? '').trim() !== '' ||
					(el.getAttribute('aria-labelledby') ?? '') !== '' ||
					((el as HTMLElement).innerText ?? '').trim() !== '' ||
					((el as HTMLInputElement).labels?.length ?? 0) > 0 ||
					(el.getAttribute('title') ?? '') !== '';
				for (const el of document.querySelectorAll('main input:not([type=hidden]), main select, main textarea')) {
					if (!named(el)) out.push('unnamed field: ' + el.outerHTML.slice(0, 80));
				}
				for (const el of document.querySelectorAll('button, a[href]')) {
					if (visible(el) && !named(el)) out.push('unnamed control: ' + el.outerHTML.slice(0, 80));
				}
				for (const img of document.querySelectorAll('img')) {
					if (!img.hasAttribute('alt')) out.push('image without alt: ' + (img.getAttribute('src') ?? ''));
				}
				const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
				const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
				if (dup.length) out.push('duplicate ids: ' + [...new Set(dup)].join(', '));
				const headings = document.querySelectorAll('#main h1').length;
				if (headings !== 1) out.push(`${headings} main headings`);
				return out;
			});
			expect(problems, href).toEqual([]);
		}
	});

	test('the page layout does not change width between pages (no scrollbar jumps)', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		const widths = new Set<number>();
		for (const href of ['/dashboard', '/dashboard/appointments', '/dashboard/blog/new', '/dashboard/settings']) {
			await page.goto(href);
			widths.add(await page.evaluate(() => document.documentElement.clientWidth));
		}
		expect([...widths]).toEqual([1440]);
	});

	test('the sidebar is grouped into Clinic, Website and Account', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		const sidebar = page.locator('[data-dashboard-sidebar]');
		for (const heading of ['Clinic', 'Website', 'Account']) await expect(sidebar.getByText(heading, { exact: true })).toBeVisible();
	});

	test('every private page and API refuses visitors who are not signed in', async ({ page, request }) => {
		for (const item of DASHBOARD_NAV) {
			await page.goto(item.href);
			await expect(page).toHaveURL(/\/login$/);
		}
		await page.goto('/dashboard/blog/new');
		await expect(page).toHaveURL(/\/login$/);
		expect((await request.get('/api/admin/blog')).status()).not.toBe(200);
	});

	test('appointments: status tabs and search filter the list', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/appointments');
		const rows = page.locator('[data-record-row]:visible');
		const total = await rows.count();
		expect(total).toBeGreaterThan(0);

		const pendingTab = page.locator('[data-filter-tab="pending"]');
		const expected = Number((await pendingTab.innerText()).replace(/\D/g, ''));
		await pendingTab.click();
		await expect(rows).toHaveCount(expected);
		await expect(page.locator('[data-record-row]:visible [data-status-badge]:not([data-status-badge="pending"])')).toHaveCount(0);

		await page.click('[data-filter-tab="all"]');
		await page.fill('[data-filter-search]', 'zzzz-no-match');
		await expect(rows).toHaveCount(0);
		await expect(page.locator('[data-filter-empty]')).toBeVisible();
		await page.fill('[data-filter-search]', '');
		await expect(rows).toHaveCount(total);
	});

	test('lists have a New button, Edit, Delete and a link to the live page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog');
		await expect(page.locator('[data-new-record]')).toHaveText(/New blog post/);
		const first = page.locator('[data-record-row]').first();
		await expect(first.locator('[data-edit]')).toBeVisible();
		await expect(first.locator('[data-delete]')).toBeVisible();
		await expect(first.locator('a[title="View on site"]')).toHaveAttribute('href', /^\/blog\//);
	});

	test('a missing record shows a friendly not-found page', async ({ page }) => {
		await signIn(page);
		const response = await page.goto('/dashboard/blog/does-not-exist');
		expect(response?.status()).toBe(404);
		await expect(page.getByText('no longer exists')).toBeVisible();
		const unknown = await page.goto('/dashboard/not-a-section');
		expect(unknown?.status()).toBe(404);
	});

	test('settings shows the signed-in email and the clinic form', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/settings');
		await expect(page.locator('[data-account-email]')).toHaveText(EMAIL);
		await expect(page.locator('[data-field][data-key="email"]')).toBeVisible();
		await expect(page.locator('[data-field][data-key="schedule"]')).toBeVisible();
	});

	test('the edit form lets you add, reorder and remove repeating sections', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		const add = page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-add]');
		const items = page.locator('[data-field][data-key="sections"] > [data-repeater] > [data-items] > [data-item]');
		await add.click();
		await add.click();
		await expect(items).toHaveCount(2);
		await expect(items.nth(0).locator('[data-item-title]').first()).toHaveText('Section 1');
		await items.nth(1).locator('[data-field][data-key="heading"] [data-input]').fill('Second');
		await items.nth(1).locator('[data-move="up"]').first().click();
		await expect(items.nth(0).locator('[data-field][data-key="heading"] [data-input]').first()).toHaveValue('Second');
		await expect(items.nth(0).locator('[data-item-title]').first()).toHaveText('Section 1');
		await items.nth(0).locator('[data-remove]').first().click();
		await expect(items).toHaveCount(1);
	});

	test('the Cancel and Save buttons are a compact pair: a backdrop while floating, none at the end of the page', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		const bar = page.locator('[data-form-actions]');
		const inner = page.locator('[data-form-actions-inner]');
		const backdrop = () => inner.evaluate((el) => getComputedStyle(el).backgroundColor);

		// Mid-form: floating, with a small backdrop, and only as wide as the two buttons.
		await expect(bar).toHaveAttribute('data-stuck', '');
		expect(await backdrop()).not.toBe('rgba(0, 0, 0, 0)');
		expect((await inner.boundingBox())!.width).toBeLessThan(400);
		await expect(inner.getByRole('link', { name: 'Cancel' })).toBeVisible();
		await expect(inner.getByRole('button', { name: 'Add blog post' })).toBeVisible();

		// End of the page: just the two buttons, no backdrop.
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		await expect(bar).not.toHaveAttribute('data-stuck', '');
		await expect.poll(backdrop).toBe('rgba(0, 0, 0, 0)');
	});

	test('long pages scroll normally (nothing is clipped) and never overflow sideways', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 700 });
		await signIn(page);
		for (const item of DASHBOARD_NAV.slice(1)) {
			await page.goto(item.href);
			const { sideways, mainBottomVisible } = await page.evaluate(() => {
				window.scrollTo(0, document.documentElement.scrollHeight);
				const main = document.querySelector('#main')!.getBoundingClientRect();
				return {
					sideways: document.documentElement.scrollWidth > innerWidth,
					mainBottomVisible: main.bottom <= innerHeight + 1,
				};
			});
			expect(sideways, `${item.label} sideways`).toBe(false);
			expect(mainBottomVisible, `${item.label} reaches the bottom`).toBe(true);
		}
	});

	test('on a phone the pages stack, forms fit, and nothing overflows sideways', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await signIn(page);
		for (const href of [...DASHBOARD_NAV.slice(1).map((i) => i.href), '/dashboard/blog/new', '/dashboard/appointments/new']) {
			await page.goto(href);
			const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
			expect(sideways, href).toBe(false);
		}
		await page.goto('/dashboard/appointments');
		await page.locator('[data-dashboard-menu] summary').click();
		await expect(page.locator('[data-dashboard-menu]').getByRole('link', { name: 'Blog', exact: true })).toBeVisible();
		// Labels must stay visible in the phone menu even if the desktop sidebar was collapsed.
		await expect(page.locator('[data-dashboard-menu] [data-dashboard-nav-item]').first()).toContainText(/\w/);
	});
});
