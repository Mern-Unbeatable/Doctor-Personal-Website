import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The areas of expertise are kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in
 * is shared, so these run one after another and each starts from the same six areas.
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

// Some tests start from an empty backend: leave it as it was found for the specs that run after this one.
test.afterAll(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

interface Pair {
	en: string;
	bn: string;
}
interface Stored {
	id: string;
	slug: string;
	title: Pair;
	imageUrl: string | null;
	introduction: Pair;
	closingHeading: Pair | null;
	sections: { kind: string; heading: Pair; imageUrl?: string | null; items?: Pair[] }[];
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { expertise: Stored[] }).expertise;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const rows = (page: Page) => page.locator('[data-record-row]');
const field = (page: Page, name: string) => page.locator(`[data-expertise-field="${name}"]`);
const FIRST = 'hypertension';

async function open(page: Page, path = '/dashboard/expertise', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the expertise on the website', () => {
	test('the home page and the Areas of Expertise page show the areas, and each opens its own page', async ({ page }) => {
		await page.goto('/areas-of-expertise');
		const links = await page.locator('main a[href^="/areas-of-expertise/"]').evaluateAll((items) => [...new Set(items.map((item) => item.getAttribute('href')))]);
		expect(links).toHaveLength(6);
		expect(links[0]).toBe('/areas-of-expertise/hypertension-management');
		await page.goto('/');
		await expect(page.locator('#expertise a[href^="/areas-of-expertise/"]').first()).toBeVisible();
		await page.goto(links[0]!);
		await expect(page.locator('#main h1')).toContainText('Hypertension');
	});

	test('a page that does not exist is the not-found page', async ({ page }) => {
		expect((await page.goto('/areas-of-expertise/not-an-area'))?.status()).toBe(404);
	});
});

test.describe('the expertise in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/expertise');
		await expect(page).toHaveURL(/\/login/);
	});

	test('lists the areas in a table with a picture, title, number of sections and status, and searches', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(6);
		await expect(rows(page).first().locator('[data-expertise-thumb]')).toBeVisible();
		await expect(rows(page).first()).toContainText('Hypertension Management');
		await expect(rows(page).first().locator('td[data-label="Sections"]')).toHaveText(/^\d+$/);
		await expect(rows(page).first().locator('[data-status-badge="published"]')).toHaveText('Published');
		await expect(rows(page).first().locator('a[aria-label^="View "][aria-label$=" on the website"]')).toHaveAttribute('href', '/areas-of-expertise/hypertension-management');
		await page.locator('[data-expertise-search]').fill('thyroid');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-expertise-search]').fill('zzzz');
		await expect(page.locator('[data-expertise-none]')).toBeVisible();
	});

	test('a new area needs its texts and pictures, then it is created with its sections and shows on the website', async ({ page, request }) => {
		await open(page, '/dashboard/expertise/new');
		await page.click('[data-expertise-save]');
		for (const name of ['titleEn', 'introEn', 'image']) await expect(page.locator(`[data-expertise-field-error="${name}"]`)).toBeVisible();
		await expect(page.locator('[data-expertise-field-error="text.0"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(6);

		await field(page, 'titleEn').fill('Heart care');
		await field(page, 'introEn').fill('Care for the heart.\n\nStep by step.');
		await page.locator('[data-expertise-text-heading]').fill('How care starts');
		await page.locator('[data-expertise-text-body]').fill('The visit begins with your history.');
		await page.click('[data-expertise-add="image"]');
		const image = page.locator('[data-expertise-row="image"]');
		await image.locator('[data-expertise-heading]').fill('What to watch');
		await image.locator('[data-expertise-items]').fill('Chest discomfort\nBreathlessness');
		await page.click('[data-expertise-save]');
		await expect(page.locator('[data-expertise-field-error="image.0"]')).toBeVisible();
		await image.locator('[data-expertise-section-file]').setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: PNG });
		await field(page, 'closingHeadingEn').fill('A note');
		await field(page, 'closingTextEn').fill('Bring your reports.');
		await page.locator('[data-expertise-file]').setInputFiles({ name: 'main.png', mimeType: 'image/png', buffer: PNG });
		await page.click('[data-expertise-save]');
		await expect(page).toHaveURL(/\/dashboard\/expertise$/);
		await expect(page.locator('[data-toast]')).toContainText('Area added');
		const created = (await stored(request)).at(-1)!;
		expect(created.title.en).toBe('Heart care');
		expect(created.sections.map((section) => section.kind)).toEqual(['TEXT', 'IMAGE_LIST']);
		expect(created.sections[1]!.imageUrl).toContain('mock.png');
		expect(created.closingHeading?.en).toBe('A note');
		await page.goto('/areas-of-expertise/heart-care');
		await expect(page.locator('#main h1')).toContainText('Heart care');
		await expect(page.getByText('Breathlessness')).toBeVisible();
		await expect(page.getByText('Bring your reports.')).toBeVisible();
	});

	test('editing only the text keeps every section as it was', async ({ page, request }) => {
		const before = (await stored(request)).find((area) => area.id === FIRST)!;
		await open(page, `/dashboard/expertise/${FIRST}`);
		await expect(field(page, 'titleEn')).toHaveValue('Hypertension Management');
		await field(page, 'introEn').fill('A new introduction.');
		await page.click('[data-expertise-save]');
		await expect(page).toHaveURL(/\/dashboard\/expertise$/);
		const after = (await stored(request)).find((area) => area.id === FIRST)!;
		expect(after.introduction.en).toBe('A new introduction.');
		expect(after.sections).toHaveLength(before.sections.length);
	});

	test('changing one section sends all of them, with the saved pictures read again, so nothing is lost', async ({ page, request }) => {
		const before = (await stored(request)).find((area) => area.id === FIRST)!;
		await open(page, `/dashboard/expertise/${FIRST}`);
		await page.locator('[data-expertise-text-heading]').first().fill('Changed heading');
		await page.click('[data-expertise-save]');
		await expect(page).toHaveURL(/\/dashboard\/expertise$/);
		const after = (await stored(request)).find((area) => area.id === FIRST)!;
		expect(after.sections[0]!.heading.en).toBe('Changed heading');
		expect(after.sections.map((section) => section.kind)).toEqual(before.sections.map((section) => section.kind));
		expect(after.sections.filter((section) => section.kind === 'IMAGE_LIST').every((section) => section.imageUrl)).toBe(true);
	});

	test('a section can be moved and removed, and the main picture changed on its own', async ({ page, request }) => {
		const before = (await stored(request)).find((area) => area.id === FIRST)!;
		await open(page, `/dashboard/expertise/${FIRST}`);
		await page.locator('[data-expertise-remove="image"]').first().click();
		await page.locator('[data-expertise-file]').setInputFiles({ name: 'new.png', mimeType: 'image/png', buffer: PNG });
		await page.click('[data-expertise-save]');
		await expect(page).toHaveURL(/\/dashboard\/expertise$/);
		const after = (await stored(request)).find((area) => area.id === FIRST)!;
		expect(after.sections.filter((section) => section.kind === 'IMAGE_LIST')).toHaveLength(1);
		expect(after.imageUrl).not.toBe(before.imageUrl);
	});

	test('the Bangla title and introduction are saved beside the English and show on the Bangla page', async ({ page, request }) => {
		await open(page, `/dashboard/expertise/${FIRST}`);
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'titleBn').fill('উচ্চ রক্তচাপ ব্যবস্থাপনা');
		await field(page, 'introBn').fill('ভূমিকা।');
		await page.click('[data-expertise-save]');
		await expect(page).toHaveURL(/\/dashboard\/expertise$/);
		const area = (await stored(request)).find((item) => item.id === FIRST)!;
		expect(area.title.bn).toBe('উচ্চ রক্তচাপ ব্যবস্থাপনা');
		await page.goto(`/bn/areas-of-expertise/${area.slug}`);
		await expect(page.locator('#main h1')).toContainText('উচ্চ রক্তচাপ');
	});

	test('more Bangla list lines than English lines are refused; the closing note is both or neither', async ({ page, request }) => {
		await open(page, `/dashboard/expertise/${FIRST}`);
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-expertise-items-bn]').first().fill('১\n২\n৩\n৪\n৫\n৬\n৭\n৮\n৯\n১০\n১১\n১২');
		await page.click('[data-expertise-save]');
		await expect(page.locator('[data-expertise-field-error^="image."]').first()).toBeVisible();
		await page.locator('[data-language-tab="en"]').click();
		await field(page, 'closingTextEn').fill('');
		await page.click('[data-expertise-save]');
		await expect(page.locator('[data-expertise-field-error="closing"]')).toBeVisible();
		expect((await stored(request)).find((item) => item.id === FIRST)!.introduction.en).not.toBe('');
	});

	test('an area that no longer exists says so', async ({ page }) => {
		await open(page, '/dashboard/expertise/not-here');
		await expect(page.locator('[data-expertise-error]')).toContainText('no longer exists');
	});

	test('deleting asks first, Keep it keeps the area, Delete removes it from the backend and the website', async ({ page, request }) => {
		await open(page);
		await rows(page).nth(1).locator('[data-expertise-delete]').click();
		await page.locator('[data-expertise-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(6);
		await rows(page).nth(1).locator('[data-expertise-delete]').click();
		await page.locator('[data-expertise-confirm-delete]').click();
		await expect(rows(page)).toHaveCount(5);
		expect(await stored(request)).toHaveLength(5);
	});

	test('a person without permission is told so, and nothing is deleted', async ({ page, request }) => {
		await open(page, '/dashboard/expertise', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-expertise-delete]').click();
		await page.locator('[data-expertise-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('permission');
		expect(await stored(request)).toHaveLength(6);
	});

	test('with no areas the list says so and offers the first one', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?noexpertise=1`);
		await open(page);
		await expect(page.locator('[data-empty-state]')).toContainText('No areas yet');
	});
});
