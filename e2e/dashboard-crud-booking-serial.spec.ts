import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * Booking with serial numbers. Every appointment is 10 minutes and has a serial number; a time goes to one patient only,
 * so bookings never overlap; a full day sends the patient to the compounder or the doctor; a cancelled booking keeps its
 * time. The bookings are saved on the server, so these tests run one at a time and the saved file is removed at the end.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const MARK = `E2E${Date.now().toString(36)}`;
/** The chamber with the shorter day (Saturday and Sunday, 10:00 to 14:00: 24 appointments). */
const SHORT_DAY_CHAMBER = 'city-care';

const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (!existsSync(dataDir)) return;
	for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

interface Picked {
	chamber: string;
	date: string;
	time: string;
	serial: number;
}

/** Opens the booking window, chooses a chamber, the first date offered, and returns the date. */
async function openDay(page: Page, chamber: string, lang = ''): Promise<string> {
	await page.goto(`${lang}/book-appointment`);
	const form = page.locator('form[action^="mailto:"]');
	await form.scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
	await form.locator('[data-booking-chamber]').selectOption(chamber);
	await form.locator('[data-booking-open]').click();
	const dateSelect = form.locator('[data-booking-date]');
	const date = await dateSelect.locator('option').nth(1).getAttribute('value');
	await dateSelect.selectOption(date!);
	await expect(form.locator('[data-booking-slot]').first()).toBeVisible();
	return date!;
}

/** Picks the slot at this place in the list of the free ones, and closes the window. Returns what was picked. */
async function pickFreeSlot(page: Page, chamber: string, date: string, nth = 0): Promise<Picked> {
	const free = page.locator('form[action^="mailto:"] [data-booking-slot]:not([data-taken])');
	const slot = free.nth(nth);
	const time = (await slot.getAttribute('data-time'))!;
	const serial = Number(await slot.getAttribute('data-serial'));
	await slot.click();
	await page.locator('[data-booking-confirm]').click();
	return { chamber, date, time, serial };
}

async function sendForm(page: Page, name: string) {
	const form = page.locator('form[action^="mailto:"]');
	await form.getByPlaceholder('Name').fill(name);
	await form.getByPlaceholder('Email').fill('patient@example.com');
	await form.locator('select[name="service"]').selectOption({ index: 1 });
	await form.locator('button[type="submit"]').click();
}

async function doctorSignIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const post = (page: Page, body: Record<string, string>) => page.request.post('/api/appointments', { data: { phone: '', message: 'x', website: '', ...body } });

test('every time of the day shows its serial number, in steps of 10 minutes', async ({ page }) => {
	await openDay(page, 'popular-clinic');
	const slots = page.locator('form[action^="mailto:"] [data-booking-slot]');
	const times = await slots.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.time));
	expect(times.slice(0, 4)).toEqual(['11:00', '11:10', '11:20', '11:30']);
	expect(times).toHaveLength(48);
	for (const index of [0, 1, 2, 47]) expect(await slots.nth(index).getAttribute('data-serial')).toBe(String(index + 1));
	await expect(slots.nth(2)).toContainText('Serial 3');
});

test('a patient books a time: the serial number is shown, and that time is then booked for everyone else', async ({ page }) => {
	const date = await openDay(page, SHORT_DAY_CHAMBER);
	const picked = await pickFreeSlot(page, SHORT_DAY_CHAMBER, date, 2);
	await expect(page.locator('[data-booking-chosen]')).toContainText(`Serial ${picked.serial}`);
	await sendForm(page, `${MARK} First`);
	const note = page.locator('[data-booking-serial]');
	await expect(note).toBeVisible();
	await expect(note).toHaveAttribute('data-booking-serial', String(picked.serial));
	await expect(note).toContainText(`serial number is ${picked.serial}`);

	// The same day again: that time is booked, and cannot be picked.
	await openDay(page, SHORT_DAY_CHAMBER);
	const taken = page.locator(`form[action^="mailto:"] [data-booking-slot][data-time="${picked.time}"]`);
	await expect(taken).toBeDisabled();
	await expect(taken).toContainText('Booked');
	await expect(taken).toHaveAttribute('data-taken', '');
	await expect(page.locator('form[action^="mailto:"] [data-booking-slot][data-taken]')).toHaveCount(1);
});

test('two patients choose the same time: the first to send gets it, the other is told and picks another', async ({ browser }: { browser: Browser }) => {
	const first = await (await browser.newContext()).newPage();
	const second = await (await browser.newContext()).newPage();
	const date = await openDay(first, SHORT_DAY_CHAMBER);
	await openDay(second, SHORT_DAY_CHAMBER);
	// Both pick the first free time.
	const a = await pickFreeSlot(first, SHORT_DAY_CHAMBER, date, 0);
	const b = await pickFreeSlot(second, SHORT_DAY_CHAMBER, date, 0);
	expect(b.time).toBe(a.time);

	await sendForm(first, `${MARK} Fast`);
	await expect(first.locator('[data-booking-serial]')).toBeVisible();

	await sendForm(second, `${MARK} Slow`);
	// The second is told, stays on the form, and the time is booked in the window.
	await expect(second.locator('[data-form-result]')).toHaveCount(0);
	await second.locator('[data-booking-open]').click();
	await expect(second.locator(`[data-booking-slot][data-time="${a.time}"]`)).toBeDisabled();
	await expect(second.locator('[data-booking-error]')).toContainText('already booked');
	const next = await pickFreeSlot(second, SHORT_DAY_CHAMBER, date, 0);
	expect(next.time).not.toBe(a.time);
	await sendForm(second, `${MARK} Slow`);
	await expect(second.locator('[data-booking-serial]')).toBeVisible();
	await first.context().close();
	await second.context().close();
});

test('the doctor sees the serial numbers; a time is given to one patient only, and a cancelled booking keeps its time', async ({ page }) => {
	await doctorSignIn(page);
	await page.goto('/dashboard/appointments');
	await expect(page.locator('[data-record-row]', { hasText: `${MARK} Fast` })).toContainText('#');
	const fast = page.locator('[data-record-row]', { hasText: `${MARK} Fast` });
	await expect(fast).toContainText('#1');

	// A compounder (or the doctor) cannot give that time to a second patient.
	const fastId = (await fast.getAttribute('data-record-id'))!;
	await page.goto(`/dashboard/appointments/${fastId}`);
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
	const chamber = await page.locator('[data-field][data-key="chamber"] [data-input]').inputValue();
	const date = await page.locator('[data-field][data-key="date"] [data-input]').inputValue();
	const time = await page.locator('[data-field][data-key="time"] [data-input]').inputValue();
	const service = await page.locator('[data-field][data-key="service"] [data-input]').inputValue();
	expect(chamber).toBe(SHORT_DAY_CHAMBER);

	await page.goto('/dashboard/appointments/new');
	await expect(page.locator('html')).toHaveAttribute('data-dashboard-ready', '');
	await page.locator('[data-field][data-key="patient"] [data-input]').fill(`${MARK} Walk In`);
	await page.locator('[data-field][data-key="service"] [data-input]').selectOption({ index: 1 });
	await page.locator('[data-field][data-key="date"] [data-input]').fill(date);
	await page.locator('[data-field][data-key="chamber"] [data-input]').selectOption(chamber);
	await page.locator('[data-field][data-key="time"] [data-input]').fill(time);
	await page.click('[data-save]');
	await expect(page.locator('[data-field][data-key="time"] [data-error]')).toContainText('already booked');
	await expect(page.locator('[data-field][data-key="time"] [data-error]')).toContainText(`${MARK} Fast`);
	// A time between two appointment times is refused too, and a free one is given its serial number.
	await page.locator('[data-field][data-key="time"] [data-input]').fill('10:05');
	await page.click('[data-save]');
	await expect(page.locator('[data-field][data-key="time"] [data-error]')).toContainText('every 10 minutes');
	await page.locator('[data-field][data-key="time"] [data-input]').fill('13:50');
	await page.click('[data-save]');
	await expect(page).toHaveURL(/\/dashboard\/appointments$/);
	await expect(page.locator('[data-record-row]', { hasText: `${MARK} Walk In` })).toContainText('#24');

	// Cancel the first booking: its time is still not given to anyone else.
	await page.goto(`/dashboard/appointments/${fastId}`);
	await page.locator('[data-field][data-key="status"] [data-input]').selectOption('cancelled');
	await page.click('[data-save]');
	await expect(page).toHaveURL(/\/dashboard\/appointments$/);
	const stillTaken = await post(page, { name: 'Late', email: 'late@example.com', date, service, chamber, time });
	expect(stillTaken.status()).toBe(409);
	expect((await stillTaken.json()) as { code: string }).toMatchObject({ code: 'taken' });
});

test('when every time of the day is taken the patient is told to contact the compounder or the doctor', async ({ page }) => {
	const date = await openDay(page, SHORT_DAY_CHAMBER);
	const times = await page.locator('form[action^="mailto:"] [data-booking-slot]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.time!));
	expect(times).toHaveLength(24);
	const service = (await page.locator('form[action^="mailto:"] select[name="service"] option').nth(1).getAttribute('value'))!;
	for (const time of times) {
		if (await page.locator(`form[action^="mailto:"] [data-booking-slot][data-time="${time}"][data-taken]`).count()) continue;
		const response = await post(page, { name: `${MARK} ${time}`, email: 'bulk@example.com', date, service, chamber: SHORT_DAY_CHAMBER, time });
		expect([201, 409]).toContain(response.status());
	}
	await openDay(page, SHORT_DAY_CHAMBER);
	await expect(page.locator('[data-booking-full]')).toContainText('contact the compounder or the doctor');
	await expect(page.locator('form[action^="mailto:"] [data-booking-slot]')).toHaveCount(0);
	// The server says the same to anyone who sends a time anyway.
	const late = await post(page, { name: 'Too late', email: 'late@example.com', date, service, chamber: SHORT_DAY_CHAMBER, time: times[0]! });
	expect(late.status()).toBe(409);
	expect((await late.json()) as { code: string }).toMatchObject({ code: 'full' });
	// Another date of the same chamber is still open.
	const dateSelect = page.locator('[data-booking-date]');
	const other = await dateSelect.locator('option').nth(2).getAttribute('value');
	await dateSelect.selectOption(other!);
	await expect(page.locator('form[action^="mailto:"] [data-booking-slot]').first()).toBeVisible();
	await expect(page.locator('[data-booking-full]')).toHaveCount(0);
});

test('the booking window fits a phone, and the Bangla page says Serial in Bangla', async ({ page }) => {
	for (const width of [375, 320]) {
		await page.setViewportSize({ width, height: 800 });
		await openDay(page, 'popular-clinic');
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `@${width}`).toBeLessThanOrEqual(0);
		const box = (await page.locator('form[action^="mailto:"] [data-booking-slot]').nth(5).boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(width);
	}
	await page.setViewportSize({ width: 1440, height: 900 });
	await openDay(page, 'popular-clinic', '/bn');
	await expect(page.locator('form[action^="mailto:"] [data-booking-slot]').nth(2)).toContainText('সিরিয়াল ৩');
});
