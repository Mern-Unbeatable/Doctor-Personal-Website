import { expect, test, type Page } from '@playwright/test';
import { FORBIDDEN_TOKEN, MOCK_BACKEND_URL } from './mock-backend';
import { signInAs } from './sign-in';

/**
 * The clinic settings are kept by the separate backend (the social links are still the website's own). Here the backend is the
 * small stand-in of mock-backend.ts. The stand-in is shared, so these run one after another and each starts from the same settings.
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
	clinicEmail: string;
	clinicPhone: string;
	addresses: { line: { en: string; bn: string } }[];
	openingHours: { daysLabel: { en: string; bn: string }; hoursLabel: { en: string; bn: string } }[];
	appointmentTimings: { daysLabel: { en: string; bn: string }; placeLabel: { en: string; bn: string } }[];
	onlineOpenDays: string[];
	onlineOpensAt: string;
	onlineClosesAt: string;
}
const stored = async (request: { get: (url: string) => Promise<{ json: () => Promise<unknown> }> }) => ((await (await request.get(`${MOCK_BACKEND_URL}/__state`)).json()) as { settings: Stored | null }).settings;

async function open(page: Page, options: { backendToken?: string } = {}) {
	await signInAs(page, 'doctor', { open: false, ...options });
	await page.goto('/dashboard/settings');
	await expect(page.locator('[data-settings-form]')).toBeVisible();
}
const part = (page: Page, name: string) => page.locator(`[data-settings-section-tab="${name}"]`).click();
const saved = (page: Page) => expect(page.locator('[data-toast]')).toContainText('Settings saved');

test.describe('the settings on the website', () => {
	test('the contact page shows the email, phone and address, in English and in Bangla', async ({ page }) => {
		await page.goto('/contact');
		await expect(page.getByText('hello@drkamrul.com').first()).toBeVisible();
		await expect(page.getByText('California, US').first()).toBeVisible();
		await page.goto('/bn/contact');
		await expect(page.getByText('ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র').first()).toBeVisible();
	});

	test('the booking form shows the price of all three online plans, and the online card the days and hours from the settings', async ({ page }) => {
		await page.goto('/about');
		await expect(page.locator('[data-chamber-card="online"] [data-chamber-fee]')).toHaveText('৳600 / ৳800 / ৳1000');
		await expect(page.locator('[data-chamber-card="online"]')).toContainText('9:00');
	});

	test('the pages still open when the backend cannot be reached', async ({ page }) => {
		await page.route('**/api/settings**', (route) => route.abort());
		expect((await page.goto('/contact'))?.status()).toBe(200);
		expect((await page.goto('/about'))?.status()).toBe(200);
	});
});

test.describe('the settings in the dashboard', () => {
	test('is closed to a visitor who is not signed in', async ({ page }) => {
		await page.goto('/dashboard/settings');
		await expect(page).toHaveURL(/\/login/);
	});

	test('shows the saved settings, one part at a time', async ({ page }) => {
		await open(page);
		await expect(page.locator('[data-settings-email]')).toHaveValue('hello@drkamrul.com');
		await expect(page.locator('[data-settings-phone]')).toHaveValue('+6232 1151 2211');
		await expect(page.locator('[data-settings-address]')).toHaveValue('California, US');
		await expect(page.locator('[data-settings-part="hours"]')).toHaveCount(0);
		await part(page, 'hours');
		await expect(page.locator('[data-settings-hours-row]')).toHaveCount(2);
		await part(page, 'timing');
		await expect(page.locator('[data-settings-timing-row]')).toHaveCount(2);
		await part(page, 'online');
		await expect(page.locator('[data-settings-day="monday"]')).toBeChecked();
		await expect(page.locator('[data-settings-day="sunday"]')).not.toBeChecked();
		await expect(page.locator('[data-settings-from]')).toHaveValue('09:00');
		await expect(page.locator('[data-settings-part="online"]')).not.toContainText('Online consultation fee');
	});

	test('changing the phone saves it to the backend and shows on the contact page; the other parts stay', async ({ page, request }) => {
		await open(page);
		await page.locator('[data-settings-phone]').fill('+1 555 010 7777');
		await page.click('[data-settings-save]');
		await saved(page);
		const settings = await stored(request);
		expect(settings?.clinicPhone).toBe('+1 555 010 7777');
		expect(settings?.clinicEmail).toBe('hello@drkamrul.com');
		expect(settings?.openingHours).toHaveLength(2);
		await page.goto('/contact');
		await expect(page.getByText('+1 555 010 7777').first()).toBeVisible();
	});

	test('a bad email or an empty phone is refused with a message and nothing is sent', async ({ page, request }) => {
		await open(page);
		await page.locator('[data-settings-email]').fill('not-an-email');
		await page.locator('[data-settings-phone]').fill('');
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-settings-field-error="email"]')).toContainText('email address');
		await expect(page.locator('[data-settings-field-error="phone"]')).toBeVisible();
		expect((await stored(request))?.clinicEmail).toBe('hello@drkamrul.com');
	});

	test('the Bangla address is saved beside the English line and shows on the Bangla contact page', async ({ page, request }) => {
		await open(page);
		await page.locator('[data-settings-address]').fill('California, US\nSecond line');
		await page.locator('[data-language-tab="bn"]').click();
		await page.locator('[data-settings-address-bn]').fill('ক্যালিফোর্নিয়া (পরীক্ষা)\nদ্বিতীয় লাইন');
		await page.click('[data-settings-save]');
		await saved(page);
		expect((await stored(request))?.addresses.map((a) => a.line)).toEqual([
			{ en: 'California, US', bn: 'ক্যালিফোর্নিয়া (পরীক্ষা)' },
			{ en: 'Second line', bn: 'দ্বিতীয় লাইন' },
		]);
		await page.goto('/bn/contact');
		await expect(page.getByText('ক্যালিফোর্নিয়া (পরীক্ষা)').first()).toBeVisible();
	});

	test('opening hours: add, change and remove rows, with their Bangla', async ({ page, request }) => {
		await open(page);
		await part(page, 'hours');
		await page.locator('[data-settings-remove-hours]').first().click();
		await page.click('[data-settings-add-hours]');
		const rows = page.locator('[data-settings-hours-row]');
		await rows.last().locator('[data-settings-hours-days]').fill('Saturday');
		await rows.last().locator('[data-settings-hours-hours]').fill('9AM-1PM');
		await page.locator('[data-language-tab="bn"]').click();
		await rows.last().locator('[data-settings-hours-days-bn]').fill('শনিবার');
		await page.click('[data-settings-save]');
		await saved(page);
		const hours = (await stored(request))?.openingHours;
		expect(hours?.map((row) => row.daysLabel)).toEqual([{ en: 'Sunday', bn: 'রবিবার' }, { en: 'Saturday', bn: 'শনিবার' }]);
	});

	test('a row with an empty English text is refused', async ({ page }) => {
		await open(page);
		await part(page, 'timing');
		await page.click('[data-settings-add-timing]');
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-settings-field-error="timing.2"]')).toContainText('Fill in');
	});

	test('the appointment timing table is saved to the backend', async ({ page, request }) => {
		await open(page);
		await part(page, 'timing');
		await page.locator('[data-settings-timing-place]').first().fill('Popular Clinic (new)');
		await page.click('[data-settings-save]');
		await saved(page);
		expect((await stored(request))?.appointmentTimings[0]?.placeLabel.en).toBe('Popular Clinic (new)');
	});

	test('the online days and hours are saved and shown on the online card', async ({ page, request }) => {
		await open(page);
		await part(page, 'online');
		await page.locator('[data-settings-day="saturday"]').uncheck();
		await page.locator('[data-settings-from]').fill('11:00');
		await page.locator('[data-settings-to]').fill('15:00');
		await page.click('[data-settings-save]');
		await saved(page);
		const settings = await stored(request);
		expect(settings?.onlineOpenDays).not.toContain('SATURDAY');
		expect([settings?.onlineOpensAt, settings?.onlineClosesAt]).toEqual(['11:00', '15:00']);
		await page.goto('/about');
		await expect(page.locator('[data-chamber-card="online"]')).toContainText('11:00');
	});

	test('online hours with no day, or closing before opening, are refused', async ({ page, request }) => {
		await open(page);
		await part(page, 'online');
		for (const day of ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']) await page.locator(`[data-settings-day="${day}"]`).uncheck();
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-settings-field-error="online.days"]')).toBeVisible();
		await page.locator('[data-settings-day="monday"]').check();
		await page.locator('[data-settings-from]').fill('18:00');
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-settings-field-error="online.to"]')).toBeVisible();
		expect((await stored(request))?.onlineOpensAt).toBe('09:00');
	});

	test('before anything is saved every part is asked for at once, and the first save creates the settings', async ({ page, request }) => {
		await request.post(`${MOCK_BACKEND_URL}/__reset?nosettings=1`);
		await open(page);
		await expect(page.locator('[data-settings-first]')).toBeVisible();
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-settings-field-error="email"]')).toBeVisible();
		await page.locator('[data-settings-email]').fill('new@clinic.com');
		await page.locator('[data-settings-phone]').fill('01700000000');
		await page.locator('[data-settings-address]').fill('Dhaka');
		await page.locator('[data-settings-day="monday"]').check();
		await page.click('[data-settings-save]');
		await saved(page);
		const settings = await stored(request);
		expect(settings?.clinicEmail).toBe('new@clinic.com');
		expect(settings?.onlineOpenDays).toEqual(['MONDAY']);
		await expect(page.locator('[data-settings-first]')).toHaveCount(0);
	});

	test('a person without permission is told so and nothing is saved', async ({ page, request }) => {
		await open(page, { backendToken: FORBIDDEN_TOKEN });
		await page.locator('[data-settings-phone]').fill('+1 555 000 0000');
		await page.click('[data-settings-save]');
		await expect(page.locator('[data-toast]')).toContainText('permission');
		expect((await stored(request))?.clinicPhone).toBe('+6232 1151 2211');
	});

	test('the social links are still saved by the website itself', async ({ page }) => {
		await open(page);
		await expect(page.locator('[data-settings-tab="contactSocials"]')).toBeHidden();
		await part(page, 'social');
		await expect(page.locator('[data-settings-tab="contactSocials"]')).toBeVisible();
	});
});
