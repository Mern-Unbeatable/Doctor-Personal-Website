import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The About page is kept by the separate backend. Here the backend is the small stand-in of mock-backend.ts. The stand-in is
 * shared, so these run one after another and each starts from the same page (the text the website used to ship with).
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
	pageTitle: Pair;
	introduction: Pair;
	imageUrl: string | null;
	educationHeading: Pair;
	qualifications: Pair[];
	whyCards: { icon: string; title: Pair; text: Pair }[];
	treatmentBody: Pair;
	onlineCardTitle: Pair;
	onlineCardLine: Pair;
	onlineImageUrl: string | null;
	placesHeading: Pair;
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { about: Stored | null }).about;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const field = (page: Page, name: string) => page.locator(`[data-about-field="${name}"]`);
const tab = (page: Page, name: string) => page.locator(`[data-about-tab="${name}"]`).click();
const picture = (page: Page, slot: string) => page.locator(`[data-about-file="${slot}"]`).setInputFiles({ name: `${slot}.png`, mimeType: 'image/png', buffer: PNG });
const saved = (page: Page) => expect(page.locator('[data-toast]')).toContainText('About page saved');

async function open(page: Page, options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto('/dashboard/about');
	await expect(page.locator('[data-about-form]')).toBeVisible();
}

test.describe('the About page on the website', () => {
	test('shows the saved text in English and in Bangla', async ({ page }) => {
		await page.goto('/about');
		await expect(page.locator('#about-page-heading')).toHaveText('About');
		await expect(page.getByText('Education & Credentials').first()).toBeVisible();
		await page.goto('/bn/about');
		await expect(page.locator('#about-page-heading')).toHaveText('পরিচিতি');
	});

	test('still opens when the backend cannot be reached, and when nothing is saved yet', async ({ page, request }) => {
		await page.route('**/api/about**', (route) => route.abort());
		expect((await page.goto('/about'))?.status()).toBe(200);
		await page.unroute('**/api/about**');
		await request.post(`${MOCK_BACKEND_URL}/__reset?noabout=1`);
		expect((await page.goto('/about'))?.status()).toBe(200);
	});
});

test.describe('the About page in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/about');
		await expect(page).toHaveURL(/\/login/);
	});

	test('shows the saved page one part at a time, in tabs', async ({ page }) => {
		await open(page);
		await expect(page.locator('[data-about-tab]')).toHaveText(['Top of the page', 'Education and credentials', 'Areas of expertise', 'Why choose me', 'Treatment approach', 'Where I see patients']);
		await expect(field(page, 'titleEn')).toHaveValue('About');
		await expect(page.locator('[data-about-part="education"]')).toHaveCount(0);
		await tab(page, 'education');
		await expect(page.locator('[data-about-part="education"]')).toBeVisible();
		await expect(page.locator('[data-about-part="hero"]')).toHaveCount(0);
		await tab(page, 'whyChoose');
		await expect(page.locator('[data-about-card]')).toHaveCount(4);
		await tab(page, 'chambers');
		await expect(page.locator('[data-chambers-note]')).toBeVisible();
	});

	test('changing the title saves only that part and shows on the website; the Bangla title is saved beside it', async ({ page, request }) => {
		await open(page);
		await field(page, 'titleEn').fill('About the doctor');
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'titleBn').fill('ডাক্তারের পরিচয়');
		await page.click('[data-about-save]');
		await saved(page);
		const about = (await stored(request))!;
		expect(about.pageTitle).toEqual({ en: 'About the doctor', bn: 'ডাক্তারের পরিচয়' });
		expect(about.educationHeading.en).toBe('Education & Credentials');
		await page.goto('/about');
		await expect(page.locator('#about-page-heading')).toHaveText('About the doctor');
		await page.goto('/bn/about');
		await expect(page.locator('#about-page-heading')).toHaveText('ডাক্তারের পরিচয়');
	});

	test('an empty title is refused with a message and nothing is sent', async ({ page, request }) => {
		await open(page);
		await field(page, 'titleEn').fill(' ');
		await page.click('[data-about-save]');
		await expect(page.locator('[data-about-field-error="titleEn"]')).toBeVisible();
		expect((await stored(request))!.pageTitle.en).toBe('About');
	});

	test('the introduction: the first paragraph leads, the rest follow', async ({ page, request }) => {
		await open(page);
		await field(page, 'introEn').fill('Lead paragraph.\n\nSecond paragraph.\n\nThird paragraph.');
		await page.click('[data-about-save]');
		await saved(page);
		expect((await stored(request))!.introduction.en).toBe('Lead paragraph.\n\nSecond paragraph.\n\nThird paragraph.');
		await page.goto('/about');
		await expect(page.getByText('Lead paragraph.')).toBeVisible();
		await expect(page.getByText('Third paragraph.')).toBeVisible();
	});

	test('a list keeps each Bangla line beside its English line, and more Bangla lines are refused', async ({ page, request }) => {
		await open(page);
		await tab(page, 'education');
		await field(page, 'educationItemsEn').fill('MD\nMRCP');
		await page.locator('[data-language-tab="bn"]').click();
		await field(page, 'educationItemsBn').fill('এমডি');
		await page.click('[data-about-save]');
		await saved(page);
		expect((await stored(request))!.qualifications).toEqual([{ en: 'MD', bn: 'এমডি' }, { en: 'MRCP', bn: '' }]);
		await field(page, 'educationItemsBn').fill('এক\nদুই\nতিন');
		await page.click('[data-about-save]');
		await expect(page.locator('[data-about-field-error="educationItemsEn"]')).toBeVisible();
		expect((await stored(request))!.qualifications).toHaveLength(2);
	});

	test('the cards: add one, change its icon, move and remove', async ({ page, request }) => {
		await open(page);
		await tab(page, 'whyChoose');
		await page.click('[data-about-add-card]');
		const cards = page.locator('[data-about-card]');
		await expect(cards).toHaveCount(5);
		await cards.last().locator('[data-about-card-icon]').selectOption('star');
		await cards.last().locator('[data-about-card-title]').fill('New card');
		await cards.last().locator('[data-about-card-text]').fill('New card text.');
		await cards.first().locator('[data-about-card-remove]').click();
		await page.click('[data-about-save]');
		await saved(page);
		const list = (await stored(request))!.whyCards;
		expect(list).toHaveLength(4);
		expect(list.at(-1)).toMatchObject({ icon: 'star', title: { en: 'New card' }, text: { en: 'New card text.' } });
		await cards.last().locator('[data-about-card-title]').fill('');
		await page.click('[data-about-save]');
		await expect(page.locator('[data-about-field-error="card.3"]')).toBeVisible();
	});

	test('the treatment approach paragraphs are saved', async ({ page, request }) => {
		await open(page);
		await tab(page, 'approach');
		await field(page, 'approachEn').fill('One.\n\nTwo.');
		await page.click('[data-about-save]');
		await saved(page);
		expect((await stored(request))!.treatmentBody.en).toBe('One.\n\nTwo.');
		await page.goto('/about');
		await expect(page.getByText('Two.', { exact: true })).toBeVisible();
	});

	test('the online card: title, second line and picture; the picture can be removed', async ({ page, request }) => {
		await open(page);
		await tab(page, 'chambers');
		await field(page, 'onlineTitleEn').fill('Video visit');
		await field(page, 'onlineLineEn').fill('Wherever you are');
		await picture(page, 'onlineImage');
		await page.click('[data-about-save]');
		await saved(page);
		const about = (await stored(request))!;
		expect(about.onlineCardTitle.en).toBe('Video visit');
		expect(about.onlineCardLine.en).toBe('Wherever you are');
		expect(about.onlineImageUrl).toContain('mock.png');
		await page.locator('[data-about-remove-picture]').click();
		await page.click('[data-about-save]');
		await expect.poll(async () => (await stored(request))!.onlineImageUrl).toBeNull();
	});

	test('a picture can be changed on its own', async ({ page, request }) => {
		const before = (await stored(request))!.imageUrl;
		await open(page);
		await picture(page, 'image');
		await expect(page.locator('[data-about-photo-name="image"]')).toBeVisible();
		await page.click('[data-about-save]');
		await saved(page);
		const about = (await stored(request))!;
		expect(about.imageUrl).not.toBe(before);
		expect(about.pageTitle.en).toBe('About');
	});

	test('before anything is saved every part and the three pictures are asked for at once, and the first save creates the page', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?noabout=1`);
		await open(page);
		await expect(page.locator('[data-about-first]')).toBeVisible();
		await page.click('[data-about-save]');
		await expect(page.locator('[data-about-field-error="titleEn"]')).toBeVisible();
		expect(await stored(request)).toBeNull();
		await field(page, 'titleEn').fill('About');
		await field(page, 'introEn').fill('Intro one.\n\nIntro two.');
		await field(page, 'educationHeadingEn').fill('Education');
		await field(page, 'educationIntroEn').fill('Degrees.');
		await field(page, 'educationItemsEn').fill('MD');
		await field(page, 'expertiseHeadingEn').fill('Expertise');
		await field(page, 'expertiseIntroEn').fill('Illnesses.');
		await field(page, 'expertiseItemsEn').fill('Diabetes');
		await field(page, 'whyHeadingEn').fill('Why me');
		await page.click('[data-about-add-card]');
		await page.locator('[data-about-card-title]').fill('Care');
		await page.locator('[data-about-card-text]').fill('Personal care.');
		await field(page, 'approachHeadingEn').fill('Approach');
		await field(page, 'approachEn').fill('Listen first.');
		await field(page, 'placesHeadingEn').fill('Where');
		await field(page, 'placesIntroEn').fill('In person or online.');
		await field(page, 'onlineTitleEn').fill('Online');
		await page.click('[data-about-save]');
		await expect(page.locator('[data-about-field-error="pictures"]')).toBeVisible();
		expect(await stored(request)).toBeNull();
		for (const slot of ['image', 'educationImage', 'expertiseImage']) await picture(page, slot);
		await page.click('[data-about-save]');
		await saved(page);
		const about = (await stored(request))!;
		expect(about.pageTitle.en).toBe('About');
		expect(about.whyCards).toHaveLength(1);
		await expect(page.locator('[data-about-first]')).toHaveCount(0);
		await expect(page.locator('[data-about-tab]')).toHaveCount(6);
	});

	test('a person without permission is told so and nothing is saved', async ({ page, request }) => {
		await open(page, { backendToken: FORBIDDEN_TOKEN });
		await field(page, 'titleEn').fill('Nope');
		await page.click('[data-about-save]');
		await expect(page.locator('[data-toast]')).toContainText('permission');
		expect((await stored(request))!.pageTitle.en).toBe('About');
	});
});
