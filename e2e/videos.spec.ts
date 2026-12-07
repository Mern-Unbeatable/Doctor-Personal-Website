import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The health videos are kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is
 * shared, so these run one after another and each starts from the same three videos.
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
	title: { en: string; bn: string };
	youtubeUrl: string;
	youtubeId: string;
	imageUrl: string | null;
	sortOrder: number;
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { videos: Stored[] }).videos;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const rows = (page: Page) => page.locator('[data-record-row]');
const field = (page: Page, name: string) => page.locator(`[data-video-field="${name}"]`);
const ID = 'jNQXAC9IVRw';

async function open(page: Page, path = '/dashboard/videos', options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto(path);
}

test.describe('the videos on the website', () => {
	test('the Blog page shows the videos in the backend order, each opening its YouTube video, in English and in Bangla', async ({ page }) => {
		await page.goto('/blog');
		const cards = page.locator('[data-blog-videos] [data-video-card]');
		await expect(cards).toHaveCount(3);
		await expect(cards.first()).toContainText('Understanding Diabetes');
		await expect(cards.first()).toHaveAttribute('href', `https://www.youtube.com/watch?v=${ID}`);
		await expect(cards.first()).toHaveAttribute('target', '_blank');
		await page.goto('/bn/blog');
		await expect(page.locator('[data-blog-videos] h2')).toHaveText(/[ঀ-৲৴-৿]/);
	});

	test('a video without a picture shows the one YouTube has', async ({ page, request }) => {
		await open(page, '/dashboard/videos/diabetes-basics');
		await page.locator('[data-video-remove-picture]').click();
		await page.click('[data-video-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		expect((await stored(request)).find((video) => video.id === 'diabetes-basics')!.imageUrl).toBeNull();
		await page.goto('/blog');
		await expect(page.locator('[data-blog-videos] [data-video-card]').first().locator('img')).toHaveAttribute('src', `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
	});

	test('the page still opens when there are no videos, with no video section', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?novideos=1`);
		expect((await page.goto('/blog'))?.status()).toBe(200);
		await expect(page.locator('[data-blog-videos]')).toHaveCount(0);
	});
});

test.describe('the videos in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/videos');
		await expect(page).toHaveURL(/\/login/);
	});

	test('lists the videos in order, with a picture, title and link, and searches', async ({ page }) => {
		await open(page);
		await expect(rows(page)).toHaveCount(3);
		await expect(rows(page).first().locator('[data-video-thumb]')).toBeVisible();
		await expect(rows(page).first()).toContainText('Understanding Diabetes: A Simple Guide');
		await expect(rows(page).first()).toContainText(`https://www.youtube.com/watch?v=${ID}`);
		await page.locator('[data-video-search]').fill('blood pressure');
		await expect(rows(page)).toHaveCount(1);
		await expect(rows(page).first().locator('[data-video-up]')).toBeDisabled();
		await page.locator('[data-video-search]').fill('zzzz');
		await expect(page.locator('[data-video-none]')).toBeVisible();
	});

	test('the arrows move a video up or down in the backend', async ({ page, request }) => {
		await open(page);
		await expect(rows(page).first().locator('[data-video-up]')).toBeDisabled();
		await expect(rows(page).last().locator('[data-video-down]')).toBeDisabled();
		await rows(page).first().locator('[data-video-down]').click();
		await expect(rows(page).nth(1)).toContainText('Understanding Diabetes');
		expect((await stored(request)).sort((a, b) => a.sortOrder - b.sortOrder).map((video) => video.id)).toEqual(['blood-pressure-at-home', 'diabetes-basics', 'preventive-checkups']);
		await page.goto('/blog');
		await expect(page.locator('[data-blog-videos] [data-video-card]').first()).toContainText('Blood Pressure');
		await open(page);
		await rows(page).nth(1).locator('[data-video-up]').click();
		await expect(rows(page).first()).toContainText('Understanding Diabetes');
	});

	test('a new video needs a title and a YouTube link; the picture is optional; it goes to the end', async ({ page, request }) => {
		await open(page, '/dashboard/videos/new');
		await page.click('[data-video-save]');
		await expect(page.locator('[data-video-field-error="titleEn"]')).toBeVisible();
		await expect(page.locator('[data-video-field-error="url"]')).toBeVisible();
		await field(page, 'url').fill('https://example.com/watch?v=jNQXAC9IVRw');
		await page.click('[data-video-save]');
		await expect(page.locator('[data-video-field-error="url"]')).toContainText('YouTube');
		expect(await stored(request)).toHaveLength(3);
		await field(page, 'titleEn').fill('Parking at the clinic');
		await field(page, 'url').fill('https://youtu.be/dQw4w9WgXcQ');
		await expect(page.locator('[data-video-photo]')).toHaveAttribute('src', 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
		await page.click('[data-video-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		await expect(page.locator('[data-toast]')).toContainText('Video added');
		const videos = (await stored(request)).sort((a, b) => a.sortOrder - b.sortOrder);
		expect(videos).toHaveLength(4);
		expect(videos.at(-1)).toMatchObject({ title: { en: 'Parking at the clinic', bn: '' }, youtubeId: 'dQw4w9WgXcQ', imageUrl: null });
		await expect(rows(page).last()).toContainText('Parking at the clinic');
	});

	test('a video can be added with its own picture, and the Bangla title shows on the Bangla Blog page', async ({ page, request }) => {
		await open(page, '/dashboard/videos/new');
		await field(page, 'titleEn').fill('Heart care');
		await field(page, 'url').fill(`https://www.youtube.com/watch?v=${ID}`);
		await page.locator('[data-video-file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'titleBn').fill('হৃদরোগের যত্ন');
		await page.click('[data-video-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		const created = (await stored(request)).find((video) => video.title.en === 'Heart care')!;
		expect(created.imageUrl).toContain('mock.png');
		expect(created.title.bn).toBe('হৃদরোগের যত্ন');
		await page.goto('/bn/blog');
		await expect(page.locator('[data-blog-videos] [data-video-card]', { hasText: 'হৃদরোগের যত্ন' })).toHaveCount(1);
	});

	test('editing sends only the change: the title, or the link, or the picture', async ({ page, request }) => {
		await open(page, '/dashboard/videos/diabetes-basics');
		await expect(field(page, 'titleEn')).toHaveValue('Understanding Diabetes: A Simple Guide');
		await field(page, 'titleEn').fill('Diabetes in short');
		await page.click('[data-video-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		const after = (await stored(request)).find((video) => video.id === 'diabetes-basics')!;
		expect(after.title.en).toBe('Diabetes in short');
		expect(after.youtubeId).toBe(ID);
		await open(page, '/dashboard/videos/diabetes-basics');
		await field(page, 'url').fill('https://youtu.be/dQw4w9WgXcQ');
		await page.locator('[data-video-file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG });
		await page.click('[data-video-save]');
		await expect(page).toHaveURL(/\/dashboard\/videos$/);
		const second = (await stored(request)).find((video) => video.id === 'diabetes-basics')!;
		expect(second.youtubeId).toBe('dQw4w9WgXcQ');
		expect(second.imageUrl).not.toBe(after.imageUrl);
	});

	test('a video that no longer exists says so', async ({ page }) => {
		await open(page, '/dashboard/videos/not-here');
		await expect(page.locator('[data-video-error]')).toContainText('no longer exists');
	});

	test('deleting asks first, Keep it keeps the video, Delete removes it from the backend and the website', async ({ page, request }) => {
		await open(page);
		await rows(page).nth(1).locator('[data-video-delete]').click();
		await page.locator('[data-video-confirm-cancel]').click();
		await expect(rows(page)).toHaveCount(3);
		await rows(page).nth(1).locator('[data-video-delete]').click();
		await expect(page.locator('[data-video-confirm]')).toContainText('Blood Pressure');
		await page.locator('[data-video-confirm-delete]').click();
		await expect(rows(page)).toHaveCount(2);
		expect(await stored(request)).toHaveLength(2);
		await page.goto('/blog');
		await expect(page.locator('[data-blog-videos] [data-video-card]')).toHaveCount(2);
	});

	test('a person without permission is told so, and nothing changes', async ({ page, request }) => {
		await open(page, '/dashboard/videos', { backendToken: FORBIDDEN_TOKEN });
		await rows(page).first().locator('[data-video-delete]').click();
		await page.locator('[data-video-confirm-delete]').click();
		await expect(page.locator('[data-toast]')).toContainText('permission');
		await rows(page).first().locator('[data-video-down]').click();
		await expect(page.locator('[data-toast]').last()).toContainText('permission');
		expect(await stored(request)).toHaveLength(3);
	});

	test('with no videos the list says so and offers the first one', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?novideos=1`);
		await open(page);
		await expect(page.locator('[data-empty-state]')).toContainText('No videos yet');
	});
});
