import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The blog is kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is shared,
 * so these run one after another and each starts from the same six posts.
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
	publishedOn: string;
	publishedOnText: string;
	imageUrl: string | null;
	introduction: Pair;
	textSections: { heading: Pair; body: Pair }[];
	imageSections: { after: number; heading: Pair; imageSide: string; imageUrl: string | null; items: Pair[] }[];
	listSections: { after: number; heading: Pair; items: Pair[] }[];
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { blog: Stored[] }).blog;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const rows = (page: Page) => page.locator('[data-record-row]');
const field = (page: Page, name: string) => page.locator(`[data-blog-field="${name}"]`);
const DIABETES = 'diabetes-prevention';

async function open(page: Page, path = '/dashboard/blog', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the blog on the website', () => {
	test('the Blog page and the home page show the posts, and each opens its own page with its sections', async ({ page }) => {
		await page.goto('/blog');
		await expect(page.locator('[data-blog-card]').first()).toContainText('Understanding Diabetes');
		await page.goto('/');
		await expect(page.locator('#articles [data-article-card], #read-articles [data-article-card]').first()).toBeVisible();
		await page.goto('/blog/understanding-diabetes-early-signs-and-prevention');
		await expect(page.locator('#main h1')).toContainText('Understanding Diabetes');
		await expect(page.getByText('What Is Diabetes?').first()).toBeVisible();
		await expect(page.getByText('Common Early Signs of Diabetes').first()).toBeVisible();
		await expect(page.getByText('Preventing Diabetes Through Lifestyle Choices').first()).toBeVisible();
	});

	test('a post that does not exist is the not-found page', async ({ page }) => {
		expect((await page.goto('/blog/not-a-post'))?.status()).toBe(404);
	});

	test('the pages still open when the backend cannot be reached', async ({ page }) => {
		await page.route('**/api/blog**', (route) => route.abort());
		expect((await page.goto('/blog'))?.status()).toBe(200);
		expect((await page.goto('/'))?.status()).toBe(200);
	});
});

test.describe('the blog in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/blog');
		await expect(page).toHaveURL(/\/login/);
	});

	test('lists the posts in a table with title, date and status, and searches', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(6);
		await expect(rows(page).first()).toContainText('Understanding Diabetes: Early Signs and Prevention');
		await expect(rows(page).first()).toContainText('January 27, 2025');
		await expect(rows(page).first().locator('[data-status-badge="published"]')).toHaveText('Published');
		await expect(rows(page).first().locator('a[aria-label^="View "][aria-label$=" on the website"]')).toHaveAttribute('href', '/blog/understanding-diabetes-early-signs-and-prevention');
		await page.locator('[data-blog-search]').fill('thyroid');
		await expect(rows(page)).toHaveCount(1);
		await page.locator('[data-blog-search]').fill('zzzz');
		await expect(page.locator('[data-blog-none]')).toBeVisible();
	});

	test('a new post needs its texts and pictures; then it is created with its sections and shows on the website', async ({ page, request }) => {
		await open(page, '/dashboard/blog/new');
		await page.click('[data-blog-save]');
		for (const name of ['titleLeadEn', 'date', 'introEn', 'image']) await expect(page.locator(`[data-blog-field-error="${name}"]`)).toBeVisible();
		await expect(page.locator('[data-blog-field-error="text.0"]')).toBeVisible();
		expect(await stored(request)).toHaveLength(6);

		await field(page, 'titleLeadEn').fill('Winter Health:');
		await field(page, 'titleRestEn').fill('Staying Well');
		await field(page, 'date').fill('2026-12-01');
		await field(page, 'introEn').fill('Tips for the cold months.\n\nStay warm.');
		await page.locator('[data-blog-text-heading]').fill('Layers');
		await page.locator('[data-blog-text-body]').fill('Dress warmly.');
		await page.click('[data-blog-add="image"]');
		const image = page.locator('[data-blog-row="image"]');
		await image.locator('[data-blog-heading]').fill('What to watch');
		await image.locator('[data-blog-items]').fill('Cough\nFever');
		await image.locator('[data-blog-side]').selectOption('Left');
		await page.click('[data-blog-save]');
		await expect(page.locator('[data-blog-field-error="image.0"]')).toBeVisible();
		await image.locator('[data-blog-section-file]').setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: PNG });
		await page.click('[data-blog-add="list"]');
		await page.locator('[data-blog-row="list"] [data-blog-heading]').fill('Daily steps');
		await page.locator('[data-blog-row="list"] [data-blog-items]').fill('Walk');
		await page.locator('[data-blog-file]').setInputFiles({ name: 'main.png', mimeType: 'image/png', buffer: PNG });
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		await expect(page.locator('[data-toast]')).toContainText('Post added');
		const created = (await stored(request))[0]!;
		expect(created.title.en).toBe('Winter Health:\nStaying Well');
		expect(created.publishedOn).toBe('2026-12-01');
		expect(created.introduction.en).toBe('Tips for the cold months.\n\nStay warm.');
		expect(created.imageSections).toHaveLength(1);
		expect(created.imageSections[0]).toMatchObject({ after: 1, imageSide: 'LEFT' });
		expect(created.imageSections[0]!.imageUrl).toContain('mock.png');
		expect(created.listSections).toHaveLength(1);
		await page.goto(`/blog/${created.slug}`);
		await expect(page.locator('#main h1')).toContainText('Winter Health');
		await expect(page.getByText('Stay warm.')).toBeVisible();
		await expect(page.getByText('What to watch').first()).toBeVisible();
	});

	test('editing only the text keeps every section as it was', async ({ page, request }) => {
		const before = (await stored(request)).find((post) => post.id === DIABETES)!;
		await open(page, `/dashboard/blog/${DIABETES}`);
		await expect(field(page, 'titleLeadEn')).toHaveValue('Understanding Diabetes:');
		await expect(page.locator('[data-blog-row="text"]')).toHaveCount(3);
		await field(page, 'introEn').fill('A new introduction.');
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		const after = (await stored(request)).find((post) => post.id === DIABETES)!;
		expect(after.introduction.en).toBe('A new introduction.');
		expect(after.textSections).toHaveLength(before.textSections.length);
		expect(after.imageSections).toHaveLength(before.imageSections.length);
		expect(after.listSections).toHaveLength(before.listSections.length);
	});

	test('changing one section sends all of them, with the saved pictures read again, so nothing is lost', async ({ page, request }) => {
		const before = (await stored(request)).find((post) => post.id === DIABETES)!;
		await open(page, `/dashboard/blog/${DIABETES}`);
		await page.locator('[data-blog-text-heading]').first().fill('What Is Diabetes (changed)?');
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		const after = (await stored(request)).find((post) => post.id === DIABETES)!;
		expect(after.textSections[0]!.heading.en).toBe('What Is Diabetes (changed)?');
		expect(after.textSections).toHaveLength(before.textSections.length);
		expect(after.imageSections.map((s) => s.heading.en)).toEqual(before.imageSections.map((s) => s.heading.en));
		expect(after.imageSections.every((section) => section.imageUrl)).toBe(true);
		expect(after.listSections.map((s) => s.heading.en)).toEqual(before.listSections.map((s) => s.heading.en));
	});

	test('a section can be moved and removed; an image section keeps its side', async ({ page, request }) => {
		await open(page, `/dashboard/blog/${DIABETES}`);
		await page.locator('[data-blog-down="text"]').first().click();
		await page.locator('[data-blog-remove="list"]').first().click();
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		const after = (await stored(request)).find((post) => post.id === DIABETES)!;
		expect(after.textSections.map((s) => s.heading.en).slice(0, 2)).toEqual(['Why Early Detection Matters', 'What Is Diabetes?']);
		expect(after.listSections).toHaveLength(0);
		expect(after.imageSections[1]!.imageSide).toBe('LEFT');
	});

	test('the main picture can be changed on its own', async ({ page, request }) => {
		const before = (await stored(request)).find((post) => post.id === DIABETES)!.imageUrl;
		await open(page, `/dashboard/blog/${DIABETES}`);
		await page.locator('[data-blog-file]').setInputFiles({ name: 'new.png', mimeType: 'image/png', buffer: PNG });
		await expect(page.locator('[data-blog-photo-name]')).toBeVisible();
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		const after = (await stored(request)).find((post) => post.id === DIABETES)!;
		expect(after.imageUrl).not.toBe(before);
		expect(after.textSections).toHaveLength(3);
	});

	test('the Bangla title and introduction are saved beside the English and show on the Bangla page', async ({ page, request }) => {
		await open(page, `/dashboard/blog/${DIABETES}`);
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'titleLeadBn').fill('ডায়াবেটিস বোঝা:');
		await field(page, 'titleRestBn').fill('প্রাথমিক লক্ষণ');
		await field(page, 'introBn').fill('ডায়াবেটিস একটি দীর্ঘস্থায়ী অবস্থা।');
		await page.click('[data-blog-save]');
		await expect(page).toHaveURL(/\/dashboard\/blog$/);
		const post = (await stored(request)).find((item) => item.id === DIABETES)!;
		expect(post.title).toEqual({ en: 'Understanding Diabetes:\nEarly Signs and Prevention', bn: 'ডায়াবেটিস বোঝা:\nপ্রাথমিক লক্ষণ' });
		await page.goto(`/bn/blog/${post.slug}`);
		await expect(page.locator('#main h1')).toContainText('ডায়াবেটিস বোঝা');
	});

	test('more Bangla list lines than English lines are refused', async ({ page, request }) => {
		await open(page, `/dashboard/blog/${DIABETES}`);
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-blog-row="list-bn"] [data-blog-items-bn]').first().fill('১\n২\n৩\n৪\n৫\n৬\n৭\n৮\n৯\n১০');
		await page.click('[data-blog-save]');
		await expect(page.locator('[data-blog-field-error^="list."]').first()).toBeVisible();
		expect((await stored(request)).find((item) => item.id === DIABETES)!.listSections.length).toBeGreaterThan(0);
	});

	test('a post that no longer exists says so', async ({ page }) => {
		await open(page, '/dashboard/blog/not-here');
		await expect(page.locator('[data-blog-error]')).toContainText('no longer exists');
	});

	test('deleting asks first, Keep it keeps the post, Delete removes it from the backend and the website', async ({ page, request }) => {
		await open(page);
		await rows(page).nth(1).locator('[data-blog-delete]').click();
		await page.locator('[data-blog-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(6);
		await rows(page).nth(1).locator('[data-blog-delete]').click();
		await expect(page.locator('[data-blog-confirm]')).toContainText('Blood Pressure');
		await page.locator('[data-blog-confirm-delete]').click();
		await expect(rows(page)).toHaveCount(5);
		expect(await stored(request)).toHaveLength(5);
	});

	test('a person without permission is told so, and nothing is deleted', async ({ page, request }) => {
		await open(page, '/dashboard/blog', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-blog-delete]').click();
		await page.locator('[data-blog-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('permission');
		expect(await stored(request)).toHaveLength(6);
	});

	test('with no posts the list says so and offers the first one', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?noblog=1`);
		await open(page);
		await expect(page.locator('[data-empty-state]')).toContainText('No posts yet');
	});
});
