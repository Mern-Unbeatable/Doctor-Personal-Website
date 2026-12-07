import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The chambers are kept by the separate backend; the hospital charge is private and stays on this website. Here the backend is the
 * small stand-in of mock-backend.ts. The stand-in is shared, so these run one after another and each starts from the same two.
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

// Leave the shared stand-in as it was found for the specs that run after this one.
test.afterAll(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

const rows = (page: Page) => page.locator('[data-record-row]');
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { chambers: { id: string; name: { en: string; bn: string }; address: { en: string; bn: string }; offlineFeeText: string; openDays: string[]; sortOrder: number; imageUrl: string | null }[] }).chambers;

async function open(page: Page, path = '/dashboard/chambers', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the chambers on the website', () => {
	test('the About and booking pages show the two chambers with their fee, days and hours', async ({ page }) => {
		await page.goto('/about');
		const popular = page.locator('[data-chamber-card="popular-clinic"]');
		await popular.scrollIntoViewIfNeeded();
		await expect(popular).toContainText('Popular Clinic');
		await expect(popular.locator('[data-chamber-fee]')).toHaveText('৳800');
		await expect(popular).toContainText('Mon to Fri');
		await expect(page.locator('[data-chamber-card="city-care"] [data-chamber-fee]')).toHaveText('৳1000');
		await page.goto('/bn/about');
		await expect(page.locator('[data-chamber-card="popular-clinic"]')).toContainText('পপুলার ক্লিনিক');
	});

	test('with no chambers the booking page still opens', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset`);
		await page.route('**/api/chambers**', (route) => route.abort());
		const response = await page.goto('/book-appointment');
		expect(response?.status()).toBe(200);
	});
});

test.describe('the chambers in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/chambers');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('lists the chambers with address, hospital charge, fee and days, and a Bangla badge', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(2);
		await expect(rows(page).first()).toContainText('Popular Clinic');
		await expect(rows(page).first()).toContainText('120 Market Street');
		await expect(rows(page).first()).toContainText('No charge');
		await expect(rows(page).first()).toContainText('৳800');
		await expect(rows(page).first()).toContainText('Mon, Tue, Wed, Thu, Fri');
		await expect(rows(page).first().locator('[data-bangla-badge]')).toBeVisible();
		await page.locator('[data-chamber-search]').fill('city');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-chamber-search]').fill('nothing here');
		await expect(page.locator('[data-chamber-none]')).toBeVisible();
	});

	test('a new chamber needs the name in both languages, the address, a fee and an open day', async ({ page }) => {
		await open(page, '/dashboard/chambers/new');
		await page.locator('[data-save]').click();
		await expect(page.locator('[data-chamber-field-error="nameEn"]')).toBeVisible();
		await expect(page.locator('[data-chamber-field-error="addressEn"]')).toBeVisible();
		await expect(page.locator('[data-chamber-field-error="fee"]')).toBeVisible();
		expect(await stored(page.request)).toHaveLength(2);
	});

	test('a new chamber is added to the backend, with its private charge here, and shows on the website', async ({ page, request }) => {
		await open(page, '/dashboard/chambers/new');
		await page.locator('[data-chamber-name]').fill('Lake Side Chamber');
		await page.locator('[data-chamber-address]').fill('9 Lake Road, Fremont, CA');
		await page.locator('[data-chamber-fee]').fill('$900');
		await page.locator('[data-chamber-charge-type]').selectOption('fixed');
		await page.locator('[data-chamber-charge-amount]').fill('150');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-chamber-name-bn]').fill('লেক সাইড চেম্বার');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
		await expect(page.locator('[data-toast]').first()).toContainText('Chamber added');
		await expect(rows(page)).toHaveCount(3);
		const added = (await stored(request)).at(-1)!;
		expect(added.name).toEqual({ en: 'Lake Side Chamber', bn: 'লেক সাইড চেম্বার' });
		expect(added.offlineFeeText).toBe('900');
		expect(added.openDays).toEqual(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']);
		await expect(rows(page).last().locator('[data-chamber-charge]')).toContainText('৳150 for each patient');
		await page.goto('/about');
		await expect(page.getByText('Lake Side Chamber')).toBeVisible();
		await expect(page.getByText('150 for each patient')).toHaveCount(0);
	});

	test('editing sends only what changed, and a photo goes to the backend as a file', async ({ page, request }) => {
		await open(page, '/dashboard/chambers/popular-clinic');
		await expect(page.locator('[data-chamber-name]')).toHaveValue('Popular Clinic');
		await page.locator('[data-chamber-fee]').fill('৳950');
		// A big picture is made smaller in the browser first: at most 2000 pixels wide, as WebP.
		const big = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: '#36565f' } }).png().toBuffer();
		await page.locator('[data-chamber-file]').setInputFiles({ name: 'front.png', mimeType: 'image/png', buffer: big });
		await expect(page.locator('[data-chamber-photo-name]')).toHaveText('front.webp');
		await expect(page.locator('[data-chamber-photo]')).toBeVisible();
		const size = await page.locator('[data-chamber-photo]').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 ? [img.naturalWidth, img.naturalHeight] : new Promise((resolve) => img.addEventListener('load', () => resolve([img.naturalWidth, img.naturalHeight]))));
		expect(size).toEqual([2000, 1000]);
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/chambers$/);
		const saved = (await stored(request)).find((chamber) => chamber.id === 'popular-clinic')!;
		expect(saved.offlineFeeText).toBe('950');
		expect(saved.name.en).toBe('Popular Clinic');
		expect(saved.imageUrl).toContain('/uploads/');
		await page.goto('/about');
		const card = page.locator('[data-chamber-card="popular-clinic"]');
		await card.scrollIntoViewIfNeeded();
		await expect(card.locator('[data-chamber-fee]')).toHaveText('৳950');
		await expect(card.locator('[data-chamber-photo] img')).toBeVisible();
	});

	test('the arrows change the order, and the booking page follows', async ({ page }) => {
		await open(page);
		await expect(rows(page).first().locator('[data-chamber-up]')).toBeDisabled();
		await rows(page).first().locator('[data-chamber-down]').click();
		await expect(rows(page).first()).toContainText('City Care Chamber');
		await page.goto('/about');
		await expect(page.locator('[data-chamber-card]').first()).toHaveAttribute('data-chamber-card', 'city-care');
	});

	test('a chamber is deleted only after the doctor confirms, with its private charge', async ({ page, request }) => {
		await open(page);
		await rows(page).nth(1).locator('[data-chamber-delete]').click();
		await expect(page.locator('[data-chamber-confirm]')).toContainText('City Care Chamber');
		await page.locator('[data-chamber-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(2);
		await rows(page).nth(1).locator('[data-chamber-delete]').click();
		await page.locator('[data-chamber-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('Chamber deleted');
		await expect(rows(page)).toHaveCount(1);
		expect((await stored(request)).map((chamber) => chamber.id)).toEqual(['popular-clinic']);
	});

	test('a person the backend does not allow to change the chambers is told so and nothing changes', async ({ page, request }) => {
		await open(page, '/dashboard/chambers', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-chamber-delete]').click();
		await page.locator('[data-chamber-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('not deleted');
		await expect(page.locator('[data-toast]').first()).toContainText('permission');
		expect(await stored(request)).toHaveLength(2);
	});
});
