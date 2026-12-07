import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The patient reviews are kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is
 * shared, so these run one after another and each starts from the same three reviews.
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

// Leave the shared stand-in as it was found for the specs that run after this one.
test.afterAll(async ({ request }) => {
	await request.post(`${MOCK_BACKEND_URL}/__reset`);
});

interface Stored {
	id: string;
	body: { en: string; bn: string };
	patientName: string;
	label: { en: string; bn: string } | null;
	rating: number;
}
const rows = (page: Page) => page.locator('[data-record-row]');
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { reviews: Stored[] }).reviews;

async function open(page: Page, path = '/dashboard/reviews', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the reviews on the website', () => {
	test('the home page carousel shows the backend reviews, in English and in Bangla', async ({ page }) => {
		await page.goto('/');
		const cards = page.locator('#reviews [data-carousel-track] > *');
		await expect(page.locator('#reviews')).toContainText('Michael R.');
		await expect(page.locator('#reviews')).toContainText('Priya N.');
		expect(await cards.count()).toBeGreaterThanOrEqual(3);
		await page.goto('/bn');
		// Bangla text where there is one, the English where the backend has none (David M.).
		await expect(page.locator('#reviews')).toContainText('ডাঃ থমাস মন দিয়ে শুনেছেন');
		await expect(page.locator('#reviews')).toContainText('I was worried about my sugar levels');
		await expect(page.locator('#reviews')).toContainText('রোগী');
	});

	test('the home page still opens when the backend cannot be reached', async ({ page }) => {
		await page.route('**/api/reviews**', (route) => route.abort());
		const response = await page.goto('/');
		expect(response?.status()).toBe(200);
	});
});

test.describe('the reviews in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/reviews');
		await expect(page).toHaveURL(/\/login$/);
	});

	test('lists the reviews with the patient, the text and the rating, and can be searched', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(3);
		await expect(rows(page).filter({ hasText: 'Michael R.' })).toContainText('5.0');
		await expect(rows(page).filter({ hasText: 'David M.' })).toContainText('4.0');
		await expect(rows(page).filter({ hasText: 'Michael R.' }).locator('[data-bangla-badge]')).toBeVisible();
		await expect(rows(page).filter({ hasText: 'David M.' }).locator('[data-bangla-badge]')).toHaveCount(0);
		await page.locator('[data-review-search]').fill('priya');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-review-search]').fill('nothing here');
		await expect(page.locator('[data-review-none]')).toBeVisible();
	});

	test('a new review needs the English text, the patient name and a rating from 1 to 5', async ({ page, request }) => {
		await open(page, '/dashboard/reviews/new');
		await page.locator('[data-save]').click();
		await expect(page.locator('[data-review-field-error="bodyEn"]')).toBeVisible();
		await expect(page.locator('[data-review-field-error="patientName"]')).toBeVisible();
		await page.locator('[data-review-body]').fill('Good care.');
		await page.locator('[data-review-name]').fill('Rahim');
		await page.locator('[data-review-rating]').fill('7');
		await page.locator('[data-save]').click();
		await expect(page.locator('[data-review-field-error="rating"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(3);
	});

	test('a review is added with no Bangla text, the label says Patient, and it shows on the home page', async ({ page, request }) => {
		await open(page, '/dashboard/reviews/new');
		await page.locator('[data-review-body]').fill('He explained everything calmly.');
		await page.locator('[data-review-name]').fill('Rahim U.');
		await page.locator('[data-number-step-down]').click();
		await expect(page.locator('[data-review-rating]')).toHaveValue('4');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/reviews$/);
		await expect(page.locator('[data-toast]').first()).toContainText('Review added');
		await expect(rows(page)).toHaveCount(4);
		const added = (await stored(request)).at(-1)!;
		expect(added).toMatchObject({ body: { en: 'He explained everything calmly.', bn: '' }, patientName: 'Rahim U.', rating: 4, label: { en: 'Patient', bn: 'রোগী' } });
		await page.goto('/');
		await expect(page.locator('#reviews')).toContainText('Rahim U.');
	});

	test('a review is added in both languages', async ({ page, request }) => {
		await open(page, '/dashboard/reviews/new');
		await page.locator('[data-review-body]').fill('Very caring.');
		await page.locator('[data-review-name]').fill('Karim');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-review-body-bn]').fill('খুবই যত্নশীল।');
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/reviews$/);
		expect((await stored(request)).at(-1)!.body).toEqual({ en: 'Very caring.', bn: 'খুবই যত্নশীল।' });
		await page.goto('/bn');
		await expect(page.locator('#reviews')).toContainText('খুবই যত্নশীল।');
	});

	test('editing sends only what changed', async ({ page, request }) => {
		await open(page, '/dashboard/reviews/michael-r');
		await expect(page.locator('[data-review-name]')).toHaveValue('Michael R.');
		await expect(page.locator('[data-review-rating]')).toHaveValue('5');
		await page.locator('[data-number-step-down]').click();
		await page.locator('[data-save]').click();
		await expect(page).toHaveURL(/\/dashboard\/reviews$/);
		await expect(page.locator('[data-toast]').first()).toContainText('Review saved');
		const saved = (await stored(request)).find((r) => r.id === 'michael-r')!;
		expect(saved.rating).toBe(4);
		expect(saved.patientName).toBe('Michael R.');
		expect(saved.body.en).toContain('Dr. Thomas took the time');
		expect(saved.body.bn).toContain('থমাস');
	});

	test('a review that does not exist says so', async ({ page }) => {
		await open(page, '/dashboard/reviews/not-there');
		await expect(page.locator('[data-review-error]')).toContainText('no longer exists');
	});

	test('a review is deleted only after the doctor confirms', async ({ page, request }) => {
		await open(page);
		const row = rows(page).filter({ hasText: 'Priya N.' });
		await row.locator('[data-review-delete]').click();
		await expect(page.locator('[data-review-confirm]')).toContainText('Priya N.');
		await page.locator('[data-review-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(3);
		await row.locator('[data-review-delete]').click();
		await page.locator('[data-review-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('Review deleted');
		await expect(rows(page)).toHaveCount(2);
		expect((await stored(request)).map((r) => r.id)).not.toContain('priya-n');
	});

	test('a person the backend does not allow to change the reviews is told so and nothing changes', async ({ page, request }) => {
		await open(page, '/dashboard/reviews', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-review-delete]').click();
		await page.locator('[data-review-confirm-delete]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('not deleted');
		await expect(page.locator('[data-toast]').first()).toContainText('permission');
		expect(await stored(request)).toHaveLength(3);
	});
});
