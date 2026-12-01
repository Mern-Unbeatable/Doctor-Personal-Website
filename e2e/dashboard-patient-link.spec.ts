import { expect, test, type Page } from '@playwright/test';

/**
 * The doctor's dashboard and the patient dashboard share one set of sample data (kept in this browser), so what the
 * patient does must show on the doctor's side, and what the doctor does must show on the patient's side.
 */
const DEMO_OTP = '123456';
const PATIENT_NUMBER = '01680092067';
const DOCTOR_EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const DOCTOR_PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function patientSignsIn(page: Page) {
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(PATIENT_NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
}

async function doctorSignsIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', DOCTOR_EMAIL);
	await page.fill('input[name=password]', DOCTOR_PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const thread = (page: Page) => page.locator('[data-thread]');

async function readyIslands(page: Page) {
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

test('a document the patient uploads reaches the doctor: notification, Patient Care list and download', async ({ page }) => {
	await patientSignsIn(page);
	await page.locator('[data-portal-nav="documents"]').click();
	await page.locator('[data-upload-input]').setInputFiles({ name: 'linked.png', mimeType: 'image/png', buffer: PNG });
	await page.locator('[data-upload-name]').fill('Linked flow scan');
	await page.locator('[data-upload-submit]').click();
	await expect(page.locator('[data-upload-success]')).toBeVisible();

	await doctorSignsIn(page);
	await page.goto('/dashboard/notifications');
	await readyIslands(page);
	const note = page.locator('[data-notification]', { hasText: 'Linked flow scan' });
	await expect(note).toBeVisible();
	await note.locator('[data-notification-view]').click();
	await expect(page).toHaveURL(/\/dashboard\/patient-care\?doc=/);
	await readyIslands(page);
	await expect(page.locator('[data-doc-preview-title]')).toHaveText('Linked flow scan');
	await expect(page.locator('[data-document-row]', { hasText: 'Linked flow scan' })).toBeVisible();
});

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');

test.describe('the doctor sends a document to the patient', () => {
	test('only the connected patient has a Send document button on the Patients list', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/patients');
		await readyIslands(page);
		await expect(page.locator('[data-send-document]')).toHaveCount(1);
		await expect(page.locator('[data-record-row]', { has: page.locator('[data-send-document]') })).toContainText('+880 1680 092067');
	});

	test('a prescription sent from the Patients list shows in the patient dashboard, with a notification, and the patient cannot delete it', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/patients');
		await readyIslands(page);
		await page.locator('[data-send-document]').click();
		await expect(page.locator('[data-send-dialog]')).toBeVisible();
		await page.locator('[data-send-submit]').click();
		await expect(page.locator('[data-send-error]')).toContainText('Choose a file');
		await page.locator('[data-send-file]').setInputFiles({ name: 'medicine.pdf', mimeType: 'application/pdf', buffer: PDF });
		await page.locator('[data-send-name]').fill('Medicine list from doctor');
		await expect(page.locator('[data-send-type]')).toHaveValue('prescription');
		await page.locator('[data-send-submit]').click();
		await expect(page.locator('[data-send-dialog]')).toBeHidden();

		// Patient Care shows it as sent to the patient
		await page.goto('/dashboard/patient-care');
		await readyIslands(page);
		await expect(page.locator('[data-document-row]', { hasText: 'Medicine list from doctor' }).locator('[data-doc-owner]')).toContainText('Sent to +8801680092067');

		await page.context().clearCookies();
		await patientSignsIn(page);
		await expect(page.locator('[data-patient-card="unread"] [data-card-value]')).not.toHaveText('0');
		await page.locator('[data-portal-nav="notifications"]').click();
		await expect(page.locator('[data-notification]', { hasText: 'Medicine list from doctor' })).toContainText('is ready');
		await page.locator('[data-portal-nav="documents"]').click();
		const row = page.locator('[data-document-row]', { hasText: 'Medicine list from doctor' });
		await expect(row).toBeVisible();
		await expect(row.locator('[data-doc-owner]')).toContainText('Sent by Dr. Thomas');
		await expect(row.locator('[data-doc-download]')).toBeVisible();
		await expect(row.locator('[data-doc-delete]')).toHaveCount(0);
		await expect(row.locator('[data-doc-update]')).toHaveCount(0);
		await row.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview-title]')).toHaveText('Medicine list from doctor');
	});

	test('a file that is not a real PDF or picture is refused', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/patients');
		await readyIslands(page);
		await page.locator('[data-send-document]').click();
		await page.locator('[data-send-file]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf at all') });
		await expect(page.locator('[data-send-error]')).toBeVisible();
		await expect(page.locator('[data-send-chosen]')).toHaveCount(0);
	});

	test('the page behind the Send document window does not scroll', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/patients');
		await readyIslands(page);
		await page.locator('[data-send-document]').click();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
		await page.locator('[data-send-cancel]').click();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
	});
});

test.describe('chat between the doctor and the patient (the Messages page)', () => {
	test('the doctor writes, the patient is told, reads it and replies, and the doctor sees the reply', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		// the patient has chatted before, so is in the list, by name, and the chat is open
		await expect(thread(page)).toHaveCount(1);
		await expect(thread(page).first()).toContainText('Stacy Mitchell');
		await expect(page.locator('[data-chat-panel]')).toBeVisible();
		await page.locator('[data-chat-input]').fill('Please take the medicine after food.');
		await page.locator('[data-chat-send]').click();
		await expect(page.locator('[data-chat-message][data-from="doctor"]').last()).toContainText('after food');

		await page.context().clearCookies();
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="notifications"]').click();
		await expect(page.locator('[data-notification]', { hasText: 'new message from the doctor' }).first()).toBeVisible();
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-chat-message][data-from="doctor"]').last()).toContainText('after food');
		await page.locator('[data-chat-input]').fill('Thank you doctor, I will.');
		await page.locator('[data-chat-send]').click();
		await expect(page.locator('[data-chat-message][data-from="patient"]').last()).toContainText('I will');

		// back with the doctor: the notification has an Open chat button that opens that patient's chat
		await doctorSignsIn(page);
		await page.goto('/dashboard/notifications');
		await readyIslands(page);
		const note = page.locator('[data-notification]', { hasText: 'New message from' }).first();
		await expect(note).toBeVisible();
		await note.locator('[data-notification-open-chat]').click();
		await expect(page).toHaveURL(/\/dashboard\/messages\?patient=/);
		await readyIslands(page);
		await expect(page.locator('[data-chat-message][data-from="patient"]').last()).toContainText('I will');
	});

	test('a new message shows as unread in the list and the menu, and opening it reads it but keeps the patient in the list', async ({ page }) => {
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		await page.locator('[data-chat-input]').fill('Is it fine to walk every day?');
		await page.locator('[data-chat-send]').click();
		await expect(page.locator('[data-chat-message][data-from="patient"]').last()).toContainText('walk every day');

		await page.context().clearCookies();
		await doctorSignsIn(page);
		await page.goto('/dashboard');
		await readyIslands(page);
		await expect(page.locator('[data-dashboard-sidebar] [data-nav-badge="messages"]')).toHaveText('1');
		await page.goto('/dashboard/messages?patient=none');
		await readyIslands(page);
		await expect(thread(page).filter({ hasText: 'Stacy Mitchell' })).toHaveAttribute('data-unread', 'true');
		await expect(thread(page).filter({ hasText: 'Stacy Mitchell' }).locator('[data-thread-unread]')).toHaveText('1');
		await thread(page).filter({ hasText: 'Stacy Mitchell' }).click();
		await expect(page.locator('[data-chat-message]', { hasText: 'walk every day' })).toBeVisible();
		await expect(thread(page).filter({ hasText: 'Stacy Mitchell' })).toHaveAttribute('data-unread', 'false');
		await expect(page.locator('[data-dashboard-sidebar] [data-nav-badge="messages"]')).toBeHidden();
		await page.reload();
		await readyIslands(page);
		await expect(thread(page).filter({ hasText: 'Stacy Mitchell' })).toHaveCount(1);
	});

	test('the Chat icon in the Patients list opens the chat with that patient', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/patients');
		await readyIslands(page);
		await expect(page.locator('[data-open-chat]')).toHaveCount(1);
		await page.locator('[data-open-chat]').click();
		await expect(page).toHaveURL(/\/dashboard\/messages\?patient=/);
		await readyIslands(page);
		await expect(page.locator('[data-chat-panel] h2')).toContainText('Stacy Mitchell');
	});

	test('Send document in the chat sends to the patient who is open', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await page.locator('[data-chat-panel] [data-send-document]').click();
		await expect(page.locator('[data-send-patient]')).toContainText('Stacy Mitchell');
		await page.locator('[data-send-file]').setInputFiles({ name: 'rx.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-send-name]').fill('Chat prescription');
		await page.locator('[data-send-submit]').click();
		await expect(page.locator('[data-send-dialog]')).toBeHidden();
		// the chat shows that a document was sent, and opens it
		const sentNote = page.locator('[data-chat-message] [data-chat-document]', { hasText: 'Chat prescription' });
		await expect(sentNote).toBeVisible();
		await expect(sentNote).toContainText('Document sent');
		await sentNote.locator('[data-chat-document-view]').click();
		await expect(page).toHaveURL(/\/dashboard\/patient-care\?doc=/);
		await readyIslands(page);
		await expect(page.locator('[data-doc-preview-title]')).toHaveText('Chat prescription');
		// closing the view lands on that document in the list, which is marked as the one just viewed
		await page.locator('[data-doc-preview-close]').click();
		const recent = page.locator('[data-document-row][data-recent]');
		await expect(recent).toHaveCount(1);
		await expect(recent).toContainText('Chat prescription');
		await expect.poll(() => recent.evaluate((el) => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom <= window.innerHeight)).toBe(true);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

		await page.context().clearCookies();
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		const patientNote = page.locator('[data-chat-message][data-from="doctor"] [data-chat-document]', { hasText: 'Chat prescription' });
		await expect(patientNote).toBeVisible();
		await patientNote.locator('[data-chat-document-view]').click();
		await expect(page.locator('[data-document-row]', { hasText: 'Chat prescription' })).toBeVisible();
	});

	test('a message can be deleted after "are you sure?"', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await page.locator('[data-chat-input]').fill('Delete me please');
		await page.locator('[data-chat-send]').click();
		const message = page.locator('[data-chat-message]', { hasText: 'Delete me please' });
		await expect(message).toBeVisible();
		await message.hover();
		await message.locator('[data-chat-delete]').click();
		await page.locator('[data-confirm-name="chat"] [data-confirm-yes]').click();
		await expect(message).toHaveCount(0);
	});

	test('a message of the other person has no delete icon, in the doctor chat and in the patient chat', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		const fromPatient = page.locator('[data-chat-message][data-from="patient"]').first();
		await expect(fromPatient).toBeVisible();
		await expect(fromPatient.locator('[data-chat-delete]')).toHaveCount(0);
		await expect(page.locator('[data-chat-message][data-from="doctor"]').first().locator('[data-chat-delete]')).toHaveCount(1);

		await page.context().clearCookies();
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-chat-message][data-from="doctor"]').first().locator('[data-chat-delete]')).toHaveCount(0);
		await expect(page.locator('[data-chat-message][data-from="patient"]').first().locator('[data-chat-delete]')).toHaveCount(1);
	});

	test('on a phone the list comes first, then the chat, with a way back', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await expect(thread(page).first()).toBeVisible();
		await expect(page.locator('[data-chat-panel]')).toBeHidden();
		await thread(page).first().click();
		await expect(page.locator('[data-chat-panel]')).toBeVisible();
		await expect(page.locator('[data-thread-list]')).toBeHidden();
		// The open chat fills the whole screen, like a messaging app: the message box at the very bottom.
		const screen = (await page.locator('[data-chat-screen]').boundingBox())!;
		expect(screen).toMatchObject({ x: 0, y: 0, width: 375, height: 800 });
		const box = (await page.locator('[data-chat-input]').boundingBox())!;
		expect(box.y + box.height).toBeGreaterThan(800 - 40);
		await expect(page.locator('[data-chat-panel] [data-call-start="video"]')).toBeVisible();
		await page.locator('[data-thread-back]').click();
		await expect(thread(page).first()).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

		// The phone's own Back button closes the chat too, and stays on Messages.
		await thread(page).first().click();
		await expect(page.locator('[data-chat-panel]')).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(/\/dashboard\/messages/);
		await expect(thread(page).first()).toBeVisible();
		await expect(page.locator('[data-chat-panel]')).toBeHidden();
	});
});

test.describe('the Messages page stays in the window', () => {
	/** Many patients, each with a message, the newest from "Patient 30"; and a long chat for the connected patient. */
	async function seed(page: Page) {
		await page.evaluate(() => {
			const base = Date.UTC(2026, 10, 20, 9, 0);
			const messages: { id: string; from: string; text: string; at: number; patient?: string }[] = [];
			for (let n = 1; n <= 30; n++) messages.push({ id: `bulk-${n}`, from: 'patient', text: `Hello from patient ${n}`, at: base + n * 60_000, patient: `+1 415 555 01${String(n).padStart(2, '0')}` });
			for (let n = 1; n <= 40; n++) messages.push({ id: `long-${n}`, from: n % 2 ? 'patient' : 'doctor', text: `Long chat message ${n}`, at: base - 86_400_000 + n * 60_000 });
			localStorage.setItem('mock-portal-data', JSON.stringify({ documents: [], notifications: [], messages, calls: [] }));
		});
	}

	test('with many patients and many messages the page does not scroll, the lists do, newest patient first', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 800 });
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await seed(page);
		await page.reload();
		await readyIslands(page);
		await expect(thread(page)).toHaveCount(31);
		await expect(thread(page).first()).toContainText('Hello from patient 30');
		const fits = await page.evaluate(() => ({ page: document.documentElement.scrollHeight <= window.innerHeight, shell: (document.querySelector('[data-dashboard-main]') as HTMLElement).scrollHeight <= (document.querySelector('[data-dashboard-main]') as HTMLElement).clientHeight + 1 }));
		expect(fits).toEqual({ page: true, shell: true });
		const list = page.locator('[data-thread-list] ul');
		expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
		await thread(page).last().click();
		const messages = page.locator('[data-chat-panel] ul').first();
		await expect(page.locator('[data-chat-message]')).toHaveCount(40);
		expect(await messages.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
		// the newest message is in view
		expect(await messages.evaluate((el) => Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 4)).toBe(true);
	});

	test('no demonstration note, no microphone, and the document button sits in the message box', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await expect(page.locator('[data-doctor-messages]')).not.toContainText('Demonstration only');
		await expect(page.locator('[data-dashboard-main]')).not.toContainText('Demonstration only');
		await expect(page.locator('[data-chat-voice]')).toHaveCount(0);
		await expect(page.locator('[data-send-document]')).toHaveCount(1);
		await expect(page.locator('form [data-send-document]')).toHaveCount(1);
	});

	for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [425, 800], [375, 700], [320, 640]] as const) {
		test(`${width}px: the page never scrolls sideways or up and down`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await doctorSignsIn(page);
			await page.goto('/dashboard/messages');
			await seed(page);
			await page.reload();
			await readyIslands(page);
			if (width < 1024) await thread(page).first().click();
			const sizes = await page.evaluate(() => ({ w: document.documentElement.scrollWidth - document.documentElement.clientWidth, h: document.documentElement.scrollHeight - window.innerHeight }));
			expect(sizes.w).toBeLessThanOrEqual(0);
			expect(sizes.h).toBeLessThanOrEqual(0);
		});
	}
});

test.describe('the patient attaches a document in the chat', () => {
	test('the paperclip sends it to the doctor: a card in both chats, the document in both lists', async ({ page }) => {
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-chat-voice]')).toHaveCount(0);
		await page.locator('[data-chat-attach]').click();
		await page.locator('[data-attach-file]').setInputFiles({ name: 'sugar.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-attach-name]').fill('Sugar chart');
		await page.locator('[data-attach-submit]').click();
		await expect(page.locator('[data-attach-dialog]')).toBeHidden();
		const card = page.locator('[data-chat-message][data-from="patient"] [data-chat-document]', { hasText: 'Sugar chart' });
		await expect(card).toBeVisible();
		await card.locator('[data-chat-document-view]').click();
		await expect(page.locator('[data-doc-preview-title]')).toHaveText('Sugar chart');
		await page.locator('[data-doc-preview-close]').click();
		await expect(page.locator('[data-document-row]', { hasText: 'Sugar chart' })).toBeVisible();

		await page.context().clearCookies();
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		const doctorCard = page.locator('[data-chat-message][data-from="patient"] [data-chat-document]', { hasText: 'Sugar chart' });
		await expect(doctorCard).toBeVisible();
		await doctorCard.locator('[data-chat-document-view]').click();
		await expect(page).toHaveURL(/\/dashboard\/patient-care\?doc=/);
		await readyIslands(page);
		await expect(page.locator('[data-doc-preview-title]')).toHaveText('Sugar chart');
	});

	test('a file that is not a real picture or PDF is refused and nothing is sent', async ({ page }) => {
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		await page.locator('[data-chat-attach]').click();
		await page.locator('[data-attach-file]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf at all') });
		await expect(page.locator('[data-attach-error]')).toBeVisible();
		await page.locator('[data-attach-submit]').click();
		await expect(page.locator('[data-attach-dialog]')).toBeVisible();
		await page.locator('[data-attach-cancel]').click();
		await expect(page.locator('[data-chat-document]')).toHaveCount(0);
	});
});

test.describe('the patient’s Messages page', () => {
	test('is its own menu item, fills the window without the page scrolling, and the chat scrolls inside', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 800 });
		await patientSignsIn(page);
		await page.evaluate(() => {
			const base = Date.now() - 86_400_000;
			const messages = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, from: i % 2 ? 'doctor' : 'patient', text: `Message number ${i + 1}`, at: base + i * 60_000 }));
			localStorage.setItem('mock-portal-data', JSON.stringify({ documents: [], notifications: [], messages, calls: [] }));
		});
		await page.reload();
		await page.locator('[data-portal-nav="messages"]').click();
		const sizes = await page.evaluate(() => ({ h: document.documentElement.scrollHeight - window.innerHeight, w: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
		expect(sizes.h).toBeLessThanOrEqual(0);
		expect(sizes.w).toBeLessThanOrEqual(0);
		const list = page.locator('[data-chat-panel] ul').first();
		expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
		expect(await list.evaluate((el) => Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 4)).toBe(true);
		await expect(page.locator('[data-chat-panel] h2')).toContainText('Dr. Thomas');
	});

	test('a new message notification opens the chat from the Notifications page', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await page.locator('[data-chat-input]').fill('Please come on Friday.');
		await page.locator('[data-chat-send]').click();
		await expect(page.locator('[data-chat-message]', { hasText: 'Please come on Friday.' })).toBeVisible();
		await page.context().clearCookies();
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="notifications"]').click();
		await page.locator('[data-notification-open-chat]').first().click();
		await expect(page.locator('[data-chat-message]', { hasText: 'Please come on Friday.' })).toBeVisible();
	});
});

test.describe('calls start from the top of the chat', () => {
	test('the doctor chat has a phone and a video icon; a call opens over the chat, can be muted and ends', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await expect(page.locator('[data-chat-panel] [data-call-start="audio"]')).toBeVisible();
		await expect(page.locator('[data-chat-panel] [data-call-start="video"]')).toBeVisible();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
		await page.locator('[data-call-start="video"]').click();
		await expect(page.locator('[data-call-dialog]')).toBeVisible();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await expect(page.locator('[data-call-camera]')).toBeVisible();
		await page.locator('[data-call-mic]').click();
		await expect(page.locator('[data-call-mic]')).toHaveAttribute('aria-pressed', 'false');
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
	});

	test('a call that took place shows in the chat of both sides as a card with its length, and can be called again', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await page.locator('[data-call-start="video"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
		const card = page.locator('[data-chat-call][data-mode="video"]').last();
		await expect(card).toContainText('Video call');
		await expect(card.locator('[data-chat-call-duration]')).toHaveText(/^\d+:\d{2}$/);
		await expect(card.locator('button')).toHaveCount(0);

		await page.context().clearCookies();
		await patientSignsIn(page);
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-chat-call][data-mode="video"]').first()).toContainText('Video call');
		await page.locator('[data-call-start="audio"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
		await expect(page.locator('[data-chat-call][data-mode="audio"]').last()).toContainText('Audio call');
	});

	test('the patient Messages has the same icons, and there is no separate Talk to the doctor page', async ({ page }) => {
		await patientSignsIn(page);
		await expect(page.locator('[data-portal-nav="consult"]')).toHaveCount(0);
		await page.locator('[data-portal-nav="messages"]').click();
		await expect(page.locator('[data-chat-panel] [data-call-start="audio"]')).toBeVisible();
		await expect(page.locator('[data-chat-panel] [data-call-start="video"]')).toBeVisible();
		await page.locator('[data-call-start="audio"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await expect(page.locator('[data-call-camera]')).toHaveCount(0);
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
		await expect(page.locator('[data-chat-panel]')).toBeVisible();
	});
});

test.describe('searching the chats', () => {
	test('the search box narrows the list of chats by name or number', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await page.evaluate(() => {
			const base = Date.now() - 3_600_000;
			const messages = [
				{ id: 's1', from: 'patient', text: 'Hello', at: base, patient: '+1 415 555 0177' },
				{ id: 's2', from: 'patient', text: 'Hi doctor', at: base + 60_000, patient: '+1 628 555 0119' },
				{ id: 's3', from: 'patient', text: 'Good day', at: base + 120_000 },
			];
			localStorage.setItem('mock-portal-data', JSON.stringify({ documents: [], notifications: [], messages, calls: [] }));
		});
		await page.reload();
		await readyIslands(page);
		await expect(thread(page)).toHaveCount(3);
		await page.locator('[data-thread-search]').fill('Amy');
		await expect(thread(page)).toHaveCount(1);
		await expect(thread(page).first()).toContainText('Amy Dunham');
		await page.locator('[data-thread-search]').fill('0119');
		await expect(thread(page)).toHaveCount(1);
		await expect(thread(page).first()).toContainText('Robert Hayes');
		await page.locator('[data-thread-search]').fill('zzz');
		await expect(thread(page)).toHaveCount(0);
		await expect(page.locator('[data-threads-no-match]')).toBeVisible();
		await page.locator('[data-thread-search]').fill('');
		await expect(thread(page)).toHaveCount(3);
	});
});

test.describe('the chat menu', () => {
	test('Clear chat is in a three-dot menu next to the call icons, asks first, and clears', async ({ page }) => {
		await doctorSignsIn(page);
		await page.goto('/dashboard/messages');
		await readyIslands(page);
		await expect(page.locator('[data-chat-clear]')).toHaveCount(0);
		await page.locator('[data-chat-menu]').click();
		await expect(page.locator('[data-chat-menu-list]')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-chat-menu-list]')).toHaveCount(0);
		await page.locator('[data-chat-menu]').click();
		await page.locator('[data-chat-clear]').click();
		await page.locator('[data-confirm-name="chat"] [data-confirm-no]').click();
		await expect(page.locator('[data-chat-message]').first()).toBeVisible();
		await page.locator('[data-chat-menu]').click();
		await page.locator('[data-chat-clear]').click();
		await page.locator('[data-confirm-name="chat"] [data-confirm-yes]').click();
		await expect(page.locator('[data-chat-message]')).toHaveCount(0);
		await expect(page.locator('[data-chat-menu]')).toHaveCount(0);
	});
});
