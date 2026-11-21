import { expect, test, type Page } from '@playwright/test';

/** Export PDF on the Patients list and on one patient's page. */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

async function readDownload(page: Page, click: () => Promise<void>) {
	const [download] = await Promise.all([page.waitForEvent('download'), click()]);
	const stream = await download.createReadStream();
	const chunks: Buffer[] = [];
	for await (const chunk of stream) chunks.push(chunk as Buffer);
	return { name: download.suggestedFilename(), bytes: Buffer.concat(chunks) };
}

test.describe('Export PDF', () => {
	test.beforeEach(async ({ page }) => {
		await signIn(page);
	});

	test('the Patients list has an Export PDF button beside New patient, and it downloads the list', async ({ page }) => {
		await page.goto('/dashboard/patients');
		const button = page.locator('[data-export-pdf]');
		await expect(button).toHaveText(/Export PDF/);
		const exportBox = (await button.boundingBox())!;
		const newBox = (await page.locator('[data-new-record]').boundingBox())!;
		expect(exportBox.x + exportBox.width).toBeLessThanOrEqual(newBox.x);
		expect(Math.abs(exportBox.y - newBox.y)).toBeLessThan(12);

		const file = await readDownload(page, () => button.click());
		expect(file.name).toMatch(/^patients-\d{4}-\d{2}-\d{2}\.pdf$/);
		expect(file.bytes.subarray(0, 5).toString()).toBe('%PDF-');
		expect(file.bytes.toString('latin1')).toContain('Stacy Mitchell');
	});

	test('one patient has an Export PDF button beside Delete, and it downloads only that patient', async ({ page }) => {
		await page.goto('/dashboard/patients');
		await page.locator('[data-edit]').first().click();
		const button = page.locator('[data-export-pdf]');
		await expect(button).toBeVisible();
		const exportBox = (await button.boundingBox())!;
		const deleteBox = (await page.locator('[data-delete]').boundingBox())!;
		expect(exportBox.x + exportBox.width).toBeLessThanOrEqual(deleteBox.x);

		const file = await readDownload(page, () => button.click());
		expect(file.name).toMatch(/^patient-[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.pdf$/);
		expect(file.bytes.subarray(0, 5).toString()).toBe('%PDF-');
		expect(file.bytes.toString('latin1')).toContain('Contact');
	});

	test('other pages have no Export PDF button, and a missing patient is refused', async ({ page }) => {
		await page.goto('/dashboard/appointments');
		await expect(page.locator('[data-export-pdf]')).toHaveCount(0);
		const response = await page.request.get('/api/admin/patients/export?id=nobody');
		expect(response.status()).toBe(404);
	});

	test('the file cannot be downloaded without signing in', async ({ browser }) => {
		const context = await browser.newContext();
		const response = await context.request.get('/api/admin/patients/export');
		expect(response.status()).toBe(401);
		await context.close();
	});
});
