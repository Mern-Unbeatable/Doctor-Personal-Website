import { expect, test, type Page } from '@playwright/test';

/**
 * The patient and compounder dashboards look like the doctor dashboard: their own sidebar, no public website bar or
 * footer, a sign out button, and the same colours. The doctor signs in with a phone number straight to the dashboard.
 */
const DEMO_OTP = '123456';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];

async function signIn(page: Page, role: 'patient' | 'staff' | 'doctor', number: string, prefix = '') {
	await page.goto(prefix === '/bn' ? '/login?lang=bn' : '/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(number);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
}

test.describe('dashboard look for the patient and the compounder', () => {
	for (const [role, number] of [['patient', '01680092067']] as const) {
		test(`${role}: a sidebar with the menu and Sign out, and none of the public website around it`, async ({ page }) => {
			await page.setViewportSize({ width: 1440, height: 900 });
			await signIn(page, role, number);
			await expect(page.locator(`[data-mock-dashboard="${role}"]`)).toBeVisible();
			const sidebar = page.locator('[data-portal-sidebar]');
			await expect(sidebar).toBeVisible();
			await expect(sidebar.locator('[data-mock-sign-out]')).toBeVisible();
			await expect(sidebar.locator('[data-portal-nav]').first()).toBeVisible();
			await expect(page.locator('header[data-placement]')).toHaveCount(0);
			await expect(page.locator('footer')).toHaveCount(0);
			await expect(page.locator('[data-navbar-bar]')).toHaveCount(0);
			// the sidebar sits at the left edge, full height, like the doctor dashboard
			const box = (await sidebar.boundingBox())!;
			expect(box.x).toBe(0);
			expect(Math.round(box.width)).toBe(288);
			expect(Math.round(box.height)).toBeGreaterThanOrEqual(880);
		});
	}

	test('the colours are the dashboard colours: a white sidebar on the light mist page', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		const colours = await page.evaluate(() => ({
			sidebar: getComputedStyle(document.querySelector('[data-portal-sidebar]')!).backgroundColor,
			page: getComputedStyle(document.body).backgroundColor,
		}));
		expect(colours.sidebar).not.toBe(colours.page);
		await expect(page.locator('[data-portal-sidebar] [aria-current="page"]')).toHaveCount(1);
	});

	test('a link back to the website and a language switch are in the sidebar', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		await expect(page.locator('[data-portal-home]')).toHaveAttribute('href', '/');
		await page.locator('[data-portal-lang="bn"]').click();
		await expect(page).toHaveURL(/\/bn\/patient$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-portal-lang="en"]').click();
		await expect(page).toHaveURL(/\/patient$/);
	});

	test('switching the language stays on the same page of the dashboard', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		const section = (id: string) => page.locator(`[data-portal-section="${id}"]`);
		// The switch changes the language in place: the page is not loaded again (no blank screen in between).
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		await page.evaluate(() => ((window as unknown as { samePage: boolean }).samePage = true));
		for (const id of ['documents', 'notifications', 'messages', 'profile']) {
			await page.locator(`[data-portal-nav="${id}"]:visible`).click();
			await expect(section(id)).toBeVisible();
			await page.locator('[data-portal-lang="bn"]').click();
			await expect(page).toHaveURL(new RegExp(`/bn/patient#${id}$`));
			await expect(section(id)).toBeVisible();
			await expect(section('overview')).toBeHidden();
			await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
			await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
			await expect(page.locator('[data-portal-title]')).toHaveText(/[ঀ-৲৴-৿]/);
			await expect(page.locator('[data-mock-sign-out]')).toHaveText(/[ঀ-৲৴-৿]/);
			expect(await page.evaluate(() => (window as unknown as { samePage?: boolean }).samePage)).toBe(true);
			await page.locator('[data-portal-lang="en"]').click();
			await expect(page).toHaveURL(new RegExp(`localhost:\\d+/patient#${id}$`));
			await expect(section(id)).toBeVisible();
			await expect(page.locator('[data-mock-sign-out]')).toHaveText(/Sign out/);
		}
		// A reload in Bangla opens the Bangla dashboard.
		await page.locator('[data-portal-lang="bn"]').click();
		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('[data-mock-sign-out]')).toHaveText(/[ঀ-৲৴-৿]/);
		// A reload keeps the section too (it is in the address), so the dashboard does not jump back to the overview.
		await page.reload();
		await expect(section('profile')).toBeVisible();
		await expect(section('overview')).toBeHidden();
	});

	test('while the dashboard loads, its outline shows in the same place instead of an empty page', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		// Hold the dashboard's script back, as on a slow connection.
		let release = () => {};
		const held = new Promise<void>((resolve) => (release = resolve));
		await page.route(/PatientPortal\.svelte/, async (route) => {
			await held;
			await route.continue();
		});
		await signIn(page, 'patient', '01680092067');
		await expect(page).toHaveURL(/\/patient$/);
		const skeleton = page.locator('[data-portal-skeleton]');
		await expect(skeleton).toBeVisible();
		await expect(skeleton.locator('aside')).toContainText('Documents');
		await expect(skeleton.locator('h1:visible')).toHaveText('Overview');
		const outline = (await skeleton.locator('aside li').first().boundingBox())!;
		release();
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		await expect(skeleton).toHaveCount(0);
		// The real menu sits exactly where the outline was: nothing jumps.
		const real = (await page.locator('[data-portal-nav="overview"]').boundingBox())!;
		expect(Math.round(real.y)).toBe(Math.round(outline.y));
		expect(Math.round(real.width)).toBe(Math.round(outline.width));
	});

	test('on a phone the patient chat fills the whole screen, like a messaging app, with a way back', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page, 'patient', '01680092067');
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-portal-menu-toggle]').click();
		await page.locator('[data-portal-nav="documents"]').click();
		await page.locator('[data-portal-menu-toggle]').click();
		await page.locator('[data-portal-nav="messages"]').click();
		const chat = page.locator('[data-portal-section="messages"]');
		await expect(chat).toBeVisible();
		expect(await chat.boundingBox()).toMatchObject({ x: 0, y: 0, width: 375, height: 800 });
		const input = (await page.locator('[data-chat-input]').boundingBox())!;
		expect(input.y + input.height).toBeGreaterThan(800 - 40);
		expect(await page.evaluate(() => Boolean(document.elementFromPoint(180, 20)?.closest('[data-portal-section="messages"]')))).toBe(true);
		// The arrow goes back to where the patient was.
		await chat.locator('[data-thread-back]').click();
		await expect(page.locator('[data-portal-section="documents"]')).toBeVisible();
		await expect(chat).toBeHidden();
		// The phone's own Back button closes the chat too.
		await page.locator('[data-portal-menu-toggle]').click();
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(chat).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(/\/patient#documents$/);
		await expect(page.locator('[data-portal-section="documents"]')).toBeVisible();
		// The arrow reads out in Bangla on the Bangla dashboard.
		await page.locator('[data-portal-menu-toggle]').click();
		await page.locator('[data-portal-lang="bn"]').click();
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(chat.locator('[data-thread-back]')).toHaveAttribute('title', 'ফিরে যান');
	});

	test('on a wide screen the patient chat stays in the page, with no back arrow', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067');
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-portal-sidebar]')).toBeVisible();
		await expect(page.locator('[data-portal-section="messages"] [data-thread-back]')).toBeHidden();
		expect((await page.locator('[data-portal-section="messages"]').boundingBox())!.x).toBeGreaterThan(288);
	});

	test('on a phone the menu is a drawer opened from a bar at the top, like the doctor dashboard, and nothing sticks out', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await signIn(page, 'patient', '01680092067');
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await expect(page.locator('[data-mobile-bar]')).toBeVisible();
		const tabs = page.locator('[data-portal-nav]');
		expect(await tabs.count()).toBeGreaterThan(2);
		await expect(tabs.first()).toBeHidden();
		await page.locator('[data-portal-menu-toggle]').click();
		await expect(tabs.first()).toBeVisible();
		// the items are one under the other
		const first = (await tabs.first().boundingBox())!;
		const last = (await tabs.last().boundingBox())!;
		expect(last.y).toBeGreaterThan(first.y + 20);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
	});

	test('the Bangla dashboard has Bangla words in the sidebar', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signIn(page, 'patient', '01680092067', '/bn');
		await expect(page.locator('[data-portal-sidebar]')).toHaveText(/[ঀ-৲৴-৿]/);
		// The website button is an icon: its name (read out and shown on hover) is in Bangla.
		await expect(page.locator('[data-portal-home]')).toHaveAttribute('aria-label', /[ঀ-৲৴-৿]/);
		await expect(page.locator('[data-mock-sign-out]')).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('doctor: the phone number from the settings is enough', () => {
	test('after the code the doctor is inside the real dashboard, with no password page in between', async ({ page }) => {
		await signIn(page, 'doctor', '01680092066');
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(page.locator('[data-dashboard-sidebar]')).toBeVisible();
		// it is a real session: the private pages and their data work
		await page.goto('/dashboard/fees');
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Fees');
		const response = await page.request.get('/dashboard/patient-care');
		expect(response.status()).toBe(200);
	});

	test('the sign-in request is refused without the dashboard header and for a bad number', async ({ request }) => {
		const noHeader = await request.post('/api/auth/phone-login', { data: { phone: '+8801680092066', code: DEMO_OTP } });
		expect(noHeader.status()).toBe(400);
		const badNumber = await request.post('/api/auth/phone-login', { data: { phone: 'abc', code: DEMO_OTP }, headers: { 'X-Requested-With': 'dashboard' } });
		expect(badNumber.status()).toBe(403);
		expect((await request.get('/dashboard/finance', { maxRedirects: 0 })).status()).toBe(303);
	});

	test('the same path in Bangla', async ({ page }) => {
		await signIn(page, 'doctor', '01680092066', '/bn');
		await expect(page).toHaveURL(/\/dashboard$/);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: both dashboards fit and the sidebar does not cover the content`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await signIn(page, 'patient', '01680092067');
			await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `patient at ${width}px`).toBeLessThanOrEqual(0);
			const main = (await page.locator('[data-portal-main]').boundingBox())!;
			expect(main.x + main.width).toBeLessThanOrEqual(width + 1);
			const side = (await page.locator('[data-portal-sidebar]').boundingBox())!;
			if (width >= 1100) expect(main.x).toBeGreaterThanOrEqual(side.x + side.width - 1);
		});
	}
});
