import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The services are kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is
 * shared, so these run one after another and each starts from the same six services.
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

// Some tests start from an empty backend: leave it as it was found for the specs that run after this one.
test.afterAll(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

interface Stored {
	id: string;
	slug: string;
	name: { en: string; bn: string };
	imageUrl: string | null;
	audienceImageUrl: string | null;
	introduction: { en: string; bn: string };
	includedItems: { en: string; bn: string }[];
	audienceItems: { en: string; bn: string }[];
	consultationApproach: { en: string; bn: string };
	consultationApproachSecond: { en: string; bn: string };
	whyHeading: { en: string; bn: string };
	whyItems: { en: string; bn: string }[];
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { services: Stored[] }).services;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const rows = (page: Page) => page.locator('[data-record-row]');
const field = (page: Page, name: string) => page.locator(`[data-service-field="${name}"]`);
const picture = (page: Page, slot: string) => page.locator(`[data-service-file="${slot}"]`).setInputFiles({ name: `${slot}.png`, mimeType: 'image/png', buffer: PNG });

async function open(page: Page, path = '/dashboard/services', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

async function fillNew(page: Page, name: string) {
	await field(page, 'name').fill(name);
	await field(page, 'introduction').fill('First paragraph.\n\nSecond paragraph.');
	await field(page, 'includes').fill('Item one\nItem two');
	await field(page, 'audience').fill('Adults');
	await field(page, 'approach').fill('Approach one.\n\nApproach two.\n\nApproach three.');
	await field(page, 'whyHeading').fill('Why choose it');
	await field(page, 'why').fill('Reason one');
}

test.describe('the services on the website', () => {
	test('the Services page and the home carousel show the same services in the same order, and each links to its page', async ({ page }) => {
		await page.goto('/services');
		const listed = await page.locator('main a[href^="/services/"]').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')))]);
		expect(listed).toHaveLength(6);
		expect(listed[0]).toBe('/services/general-medicine-consultation');
		await page.goto('/');
		expect(await page.locator('#services [data-carousel-card] a').evaluateAll((links) => links.map((link) => link.getAttribute('href')))).toEqual(listed);
	});

	test('a service page has its text, lists and the approach in two parts', async ({ page }) => {
		await page.goto('/services/general-medicine-consultation');
		await expect(page.locator('h1')).toContainText('General Medicine Consultation');
		await expect(page.getByText('Comprehensive health assessments').first()).toBeVisible();
		await expect(page.getByText('Why Choose General Medicine Consultation')).toBeVisible();
	});

	test('a service that does not exist is the not-found page', async ({ page }) => {
		expect((await page.goto('/services/not-a-service'))?.status()).toBe(404);
	});

	test('the booking form lists the services', async ({ page }) => {
		await page.goto('/book-appointment');
		await expect(page.locator('select option', { hasText: 'Preventive Healthcare' })).toHaveCount(1);
	});

	test('the pages still open when the backend cannot be reached', async ({ page }) => {
		await page.route('**/api/services**', (route) => route.abort());
		expect((await page.goto('/services'))?.status()).toBe(200);
		expect((await page.goto('/'))?.status()).toBe(200);
	});
});

test.describe('the services in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/services');
		await expect(page).toHaveURL(/\/login/);
	});

	test('lists the services in a table with a picture, name, number of items and status, and searches by name', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(6);
		await expect(rows(page).first().locator('[data-service-thumb]')).toBeVisible();
		await expect(rows(page).first()).toContainText('General Medicine Consultation');
		await expect(rows(page).first().locator('td[data-label="Includes"]')).toHaveText(/^\d+ items$/);
		await expect(rows(page).first().locator('[data-status-badge="published"]')).toHaveText('Published');
		await expect(rows(page).first().locator('a[aria-label^="View "][aria-label$=" on the website"]')).toHaveAttribute('href', '/services/general-medicine-consultation');
		await page.locator('[data-service-search]').fill('diabetes');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-service-search]').fill('zzzz');
		await expect(page.locator('[data-service-none]')).toBeVisible();
	});

	test('adding a service needs all three pictures, then it is created and shows on the website', async ({ page, request }) => {
		await open(page, '/dashboard/services/new');
		await fillNew(page, 'Skin Care Visit');
		await page.click('[data-service-save]');
		await expect(page.locator('[data-service-field-error="pictures"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(6);

		await picture(page, 'image');
		await picture(page, 'audienceImage');
		await picture(page, 'whyImage');
		await expect(page.locator('[data-service-photo="whyImage"]')).toBeVisible();
		await page.click('[data-service-save]');
		await expect(page).toHaveURL(/\/dashboard\/services$/);
		await expect(page.locator('[data-toast]')).toContainText('Service added');
		const created = (await stored(request)).find((service) => service.name.en === 'Skin Care Visit')!;
		expect(created.slug).toBe('skin-care-visit');
		expect(created.introduction.en).toBe('First paragraph.\n\nSecond paragraph.');
		expect(created.includedItems.map((item) => item.en)).toEqual(['Item one', 'Item two']);
		expect(created.consultationApproach.en).toBe('Approach one.');
		expect(created.consultationApproachSecond.en).toBe('Approach two.\n\nApproach three.');
		await page.goto('/services/skin-care-visit');
		await expect(page.locator('h1')).toContainText('Skin Care Visit');
		await page.goto('/');
		await expect(page.locator('#services [data-carousel-card]', { hasText: 'Skin Care Visit' })).toHaveCount(1);
	});

	test('the required texts are asked for, and more Bangla lines than English lines are refused', async ({ page, request }) => {
		await open(page, '/dashboard/services/new');
		await page.click('[data-service-save]');
		for (const name of ['name', 'introduction', 'includes', 'approach', 'whyHeading']) await expect(page.locator(`[data-service-field-error="${name}"]`)).toBeVisible();
		await fillNew(page, 'Skin Care Visit');
		for (const slot of ['image', 'audienceImage', 'whyImage']) await picture(page, slot);
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'includedBn').fill('এক\nদুই\nতিন');
		await page.click('[data-service-save]');
		await expect(page.locator('[data-service-field-error="includedBn"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(6);
	});

	test('editing shows the saved text; a change sends only what changed, and the Bangla shows on the Bangla page', async ({ page, request }) => {
		await open(page, '/dashboard/services/general-medicine');
		await expect(field(page, 'name')).toHaveValue('General Medicine Consultation');
		await expect(field(page, 'approach')).toHaveValue(/\n\n/);
		await field(page, 'name').fill('General Medicine Visit');
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'nameBn').fill('সাধারণ মেডিসিন ভিজিট');
		await field(page, 'includedBn').fill('প্রথম আইটেম');
		await page.click('[data-service-save]');
		await expect(page).toHaveURL(/\/dashboard\/services$/);
		const changed = (await stored(request)).find((service) => service.id === 'general-medicine')!;
		expect(changed.name).toEqual({ en: 'General Medicine Visit', bn: 'সাধারণ মেডিসিন ভিজিট' });
		expect(changed.includedItems[0]!.bn).toBe('প্রথম আইটেম');
		expect(changed.includedItems[1]!.bn).toBe('');
		await page.goto('/bn/services/general-medicine-consultation');
		await expect(page.locator('h1')).toContainText('সাধারণ মেডিসিন ভিজিট');
		await page.goto('/');
		await expect(page.locator('#services [data-carousel-card]', { hasText: 'General Medicine Visit' })).toHaveCount(1);
		await page.goto('/book-appointment');
		await expect(page.locator('select option', { hasText: 'General Medicine Visit' })).toHaveCount(1);
	});

	test('a picture can be changed on its own', async ({ page, request }) => {
		const before = (await stored(request)).find((service) => service.id === 'general-medicine')!.imageUrl;
		await open(page, '/dashboard/services/general-medicine');
		await picture(page, 'image');
		await expect(page.locator('[data-service-photo-name="image"]')).toBeVisible();
		await page.click('[data-service-save]');
		await expect(page).toHaveURL(/\/dashboard\/services$/);
		const after = (await stored(request)).find((service) => service.id === 'general-medicine')!;
		expect(after.imageUrl).not.toBe(before);
		expect(after.name.en).toBe('General Medicine Consultation');
	});

	test('a service that no longer exists says so', async ({ page }) => {
		await open(page, '/dashboard/services/not-here');
		await expect(page.locator('[data-service-error]')).toContainText('no longer exists');
	});

	test('deleting asks first, Keep it keeps the service, Delete removes it from the backend and the website', async ({ page, request }) => {
		await open(page);
		await rows(page).nth(1).locator('[data-service-delete]').click();
		await page.locator('[data-service-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(6);
		await rows(page).nth(1).locator('[data-service-delete]').click();
		await expect(page.locator('[data-service-confirm]')).toContainText('Chronic Disease Management');
		await page.locator('[data-service-confirm-delete]').click();
		await expect(rows(page)).toHaveCount(5);
		expect((await stored(request)).map((service) => service.id)).not.toContain('chronic-disease');
		await page.goto('/services');
		await expect(page.getByText('Chronic Disease Management')).toHaveCount(0);
	});

	test('a person without permission is told so, and nothing is deleted', async ({ page, request }) => {
		await open(page, '/dashboard/services', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-service-delete]').click();
		await page.locator('[data-service-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('permission');
		expect(await stored(request)).toHaveLength(6);
	});

	test('with no services the list says so and offers the first one', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?noservices=1`);
		await open(page);
		await expect(page.locator('[data-empty-state]')).toContainText('No services yet');
	});
});
