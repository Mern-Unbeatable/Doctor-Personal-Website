import { expect, test, type Page } from '@playwright/test';

/** On the patient dashboard a refresh keeps the section that was open (it is in the address), it does not go back to the overview. */

async function signIn(page: Page, path = '/login') {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill('01680092067');
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...'123456'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
}

const section = (page: Page, id: string) => page.locator(`[data-portal-section="${id}"]`);

test('a refresh keeps the section: messages, documents, notifications and profile', async ({ page }) => {
	await signIn(page);
	await expect(section(page, 'overview')).toBeVisible();
	for (const id of ['messages', 'documents', 'notifications', 'profile']) {
		await page.locator(`[data-portal-nav="${id}"]`).click();
		await expect(section(page, id)).toBeVisible();
		await expect(page).toHaveURL(new RegExp(`#${id}$`));
		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await expect(section(page, id), `after a refresh on ${id}`).toBeVisible();
		await expect(section(page, 'overview')).toBeHidden();
	}
});

test('while the dashboard loads after a refresh, the outline already shows the section that was open, not the overview', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await signIn(page);
	await page.goto('/');
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(/PatientPortal\.svelte/, async (route) => {
		await held;
		await route.continue();
	});
	await page.goto('/patient#messages');
	const skeleton = page.locator('[data-portal-skeleton]');
	await expect(skeleton).toBeVisible();
	await expect(skeleton.locator('h1:visible')).toHaveText('Messages');
	await expect(skeleton.locator('aside li').nth(3).locator('span').first()).toHaveClass(/group-data-\[section=messages\]\/skeleton:bg-brand/);
	release();
	await expect(section(page, 'messages')).toBeVisible();
	await expect(section(page, 'overview')).toBeHidden();
});

test('the overview has a clean address, and going back to it forgets the section', async ({ page }) => {
	await signIn(page);
	await page.locator('[data-portal-nav="documents"]').click();
	await expect(page).toHaveURL(/#documents$/);
	await page.locator('[data-portal-nav="overview"]').click();
	await expect(page).not.toHaveURL(/#/);
	await page.reload();
	await expect(section(page, 'overview')).toBeVisible();
});

test('the section stays when the language is switched, and in Bangla too', async ({ page }) => {
	await signIn(page);
	await page.locator('[data-portal-nav="notifications"]').click();
	await expect(page).toHaveURL(/\/patient#notifications$/);
	await page.locator('[data-portal-lang="bn"]').click();
	await expect(page).toHaveURL(/\/bn\/patient#notifications$/);
	await page.reload();
	await expect(section(page, 'notifications')).toBeVisible();
});
