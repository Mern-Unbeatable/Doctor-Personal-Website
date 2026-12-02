import { expect, test, type Page } from '@playwright/test';

/**
 * The patient dashboard: overview, documents (upload, preview, download), notifications and the call and message panel.
 * Everything is a front-end demonstration; the data stays in this browser.
 */
const DEMO_OTP = '123456';
const NUMBER = '01680092067';
const WIDTHS = [1440, 1024, 768, 425, 375, 320];
/** A real 1x1 PNG. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function signInAsPatient(page: Page, path = '/login') {
	await page.goto(path);
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
}

const tab = (page: Page, id: string) => page.locator(`[data-portal-nav="${id}"]`);
const section = (page: Page, id: string) => page.locator(`[data-portal-section="${id}"]`);

test.describe('overview', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
	});

	test('shows the summary cards, the next appointment and the recent lists', async ({ page }) => {
		for (const card of ['next', 'prescriptions', 'documents', 'unread']) await expect(page.locator(`[data-patient-card="${card}"]`)).toBeVisible();
		await expect(page.locator('[data-patient-card="prescriptions"] [data-card-value]')).toHaveText('1');
		await expect(page.locator('[data-patient-card="documents"] [data-card-value]')).toHaveText('2');
		await expect(page.locator('[data-patient-card="unread"] [data-card-value]')).toHaveText('1');
		await expect(page.locator('[data-appointment-card]')).toContainText('Popular Clinic');
		for (const list of ['prescriptions', 'documents']) await expect(page.locator(`[data-recent="${list}"]`)).toBeVisible();
		await expect(page.locator('[data-recent="prescriptions"] li')).toHaveCount(1);
	});

	test('the five sections are in a menu, Overview first, and one shows at a time', async ({ page }) => {
		await expect(tab(page, 'overview')).toHaveAttribute('aria-current', 'page');
		await expect(section(page, 'overview')).toBeVisible();
		await expect(section(page, 'documents')).toBeHidden();
		await tab(page, 'documents').click();
		await expect(section(page, 'documents')).toBeVisible();
		await expect(section(page, 'overview')).toBeHidden();
		await expect(tab(page, 'documents')).toHaveAttribute('aria-current', 'page');
	});

	test('signing out goes back to the sign-in page', async ({ page }) => {
		await page.locator('[data-mock-sign-out]').click();
		await expect(page).toHaveURL(/\/login$/);
	});
});

test.describe('page title and upload size', () => {
	test('the big heading is the name of the tab that is open', async ({ page }) => {
		await signInAsPatient(page);
		const title = page.locator('[data-portal-title]');
		for (const [id, name] of [['overview', 'Overview'], ['documents', 'Documents'], ['notifications', 'Notifications'], ['messages', 'Messages'], ['profile', 'Profile']] as const) {
			if ((page.viewportSize()?.width ?? 1280) < 1024) await page.locator('[data-portal-menu-toggle]').click();
			await tab(page, id).click();
			await expect(title).toHaveText(name);
		}
	});

	test('a big document is accepted, there is no size limit', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		await expect(page.locator('[data-mock-dashboard]')).not.toContainText('5 MB');
		const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(6 * 1024 * 1024, 32)]);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'big-scan.pdf', mimeType: 'application/pdf', buffer: pdf });
		await expect(page.locator('[data-mock-dashboard]')).not.toContainText('bigger than');
		await expect(page.locator('[data-upload-chosen]')).toContainText('big-scan.pdf');
	});
});

test.describe('documents', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
	});

	test('lists the earlier documents newest first, each with View and Download', async ({ page }) => {
		const rows = page.locator('[data-document-row]');
		await expect(rows).toHaveCount(2);
		await expect(rows.first()).toContainText('Prescription, October visit');
		await expect(rows.first().locator('[data-doc-view]')).toBeVisible();
		await expect(rows.first().locator('[data-doc-type]')).toHaveText('Prescription');
	});

	test('a picture is uploaded, appears first, can be previewed and downloaded, and tells the doctor', async ({ page }) => {
		await page.locator('[data-upload-input]').setInputFiles({ name: 'xray.png', mimeType: 'image/png', buffer: PNG });
		await expect(page.locator('[data-upload-chosen]')).toContainText('xray.png');
		await page.locator('[data-upload-name]').fill('My chest X-ray');
		await page.locator('[data-upload-type]').selectOption('report');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();

		const first = page.locator('[data-document-row]').first();
		await expect(first).toContainText('My chest X-ray');
		await expect(first.locator('[data-doc-type]')).toHaveText('Medical report');
		await expect(page.locator('[data-document-row]')).toHaveCount(3);

		// the new file opens by itself, in view, so the upload is seen to have worked
		await expect(page.locator('[data-doc-preview] img')).toBeInViewport();
		await page.locator('[data-doc-preview-close]').click();
		await expect(page.locator('[data-doc-preview]')).toHaveCount(0);
		await first.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview] img')).toBeVisible();
		await page.locator('[data-doc-preview-close]').click();

		await expect(first.locator('[data-doc-download]')).toHaveAttribute('download', 'xray.png');
		await expect(first.locator('[data-doc-download]')).toHaveAttribute('href', /^data:image\/png/);

		// the upload is told to the patient and to the doctor
		await tab(page, 'notifications').click();
		await expect(page.locator('[data-notification]', { hasText: 'My chest X-ray' })).toHaveCount(1);
		await expect(tab(page, 'notifications').locator('[data-badge]')).toHaveText('2');
	});

	test('a big PDF (over 1 MB) still opens and downloads right after the upload', async ({ page }) => {
		const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024, 32), Buffer.from('\n%%EOF')]);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'sql.pdf', mimeType: 'application/pdf', buffer: pdf });
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();
		const first = page.locator('[data-document-row]').first();
		await expect(first).toContainText('sql');
		await expect(first.locator('[data-doc-download]')).toHaveAttribute('href', /^blob:/);
		await expect(page.locator('[data-doc-preview] object')).toBeVisible();
		await expect(page.locator('[data-doc-preview]')).not.toContainText('No preview is kept');
	});

	test('View opens the document on one full page, with Download and Close, and Escape closes it', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.locator('[data-document-row]').first().locator('[data-doc-view]').click();
		const view = page.locator('[data-doc-preview]');
		await expect(view).toBeVisible();
		const box = (await view.boundingBox())!;
		expect([Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)]).toEqual([0, 0, 1440, 900]);
		await expect(view.locator('[data-doc-preview-close]')).toBeVisible();
		expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
		await page.keyboard.press('Escape');
		await expect(view).toHaveCount(0);
		expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
	});

	test('the viewer has one header: zoom works, the PDF toolbar is hidden, and the browser Back button closes it', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2048, 32), Buffer.from('\n%%EOF')]);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'agreement.pdf', mimeType: 'application/pdf', buffer: pdf });
		await page.locator('[data-upload-name]').fill('Signed agreement');
		await page.locator('[data-upload-submit]').click();
		const view = page.locator('[data-doc-preview]');
		await expect(view.locator('[data-doc-preview-title]')).toHaveText('Signed agreement');
		await expect(view.locator('object')).toHaveAttribute('data', /#toolbar=0/);

		await expect(view.locator('[data-doc-zoom-level]')).toHaveText('100%');
		await view.locator('[data-doc-zoom-in]').click();
		await expect(view.locator('[data-doc-zoom-level]')).toHaveText('125%');
		await expect(view.locator('object')).toHaveAttribute('data', /zoom=125/);
		await view.locator('[data-doc-zoom-out]').click();
		await view.locator('[data-doc-zoom-out]').click();
		await expect(view.locator('[data-doc-zoom-level]')).toHaveText('75%');
		expect(await view.locator('[data-doc-zoom-in], [data-doc-zoom-out], [data-doc-preview-close], [data-doc-preview-download]').evaluateAll((els) => els.map((el) => getComputedStyle(el).cursor))).toEqual(['pointer', 'pointer', 'pointer', 'pointer']);

		await page.goBack();
		await expect(view).toHaveCount(0);
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
	});

	test('on a phone the full-page view fits the screen', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 700 });
		await page.locator('[data-document-row]').first().locator('[data-doc-view]').click();
		const box = (await page.locator('[data-doc-preview]').boundingBox())!;
		expect([Math.round(box.width), Math.round(box.height)]).toEqual([375, 700]);
		await expect(page.locator('[data-doc-preview-close]')).toBeVisible();
	});

	test('a document can be deleted after a "are you sure?", and Keep it changes nothing', async ({ page }) => {
		await page.locator('[data-upload-input]').setInputFiles({ name: 'old.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('Old scan');
		await page.locator('[data-upload-submit]').click();
		await page.locator('[data-doc-preview-close]').click();
		const rows = page.locator('[data-document-row]');
		await expect(rows).toHaveCount(3);
		const row = rows.filter({ hasText: 'Old scan' });
		expect(await row.locator('[data-doc-delete]').evaluate((el) => getComputedStyle(el).cursor)).toBe('pointer');

		await row.locator('[data-doc-delete]').click();
		const popup = page.locator('dialog[data-confirm-name="document"]');
		await expect(popup).toBeVisible();
		// it fades and rises in rather than snapping: the open state is reached by a timed transition
		expect(await popup.evaluate((el) => getComputedStyle(el).transitionDuration)).toContain('0.22s');
		await expect(popup).toHaveCSS('opacity', '1');
		await expect(popup.locator('[data-confirm-title]')).toHaveText('Delete this document?');
		await expect(popup.locator('[data-confirm-message]')).toContainText('Old scan');
		await popup.locator('[data-confirm-no]').click();
		await expect(popup).toBeHidden();
		await expect(rows).toHaveCount(3);

		await row.locator('[data-doc-delete]').click();
		await popup.locator('[data-confirm-yes]').click();
		await expect(popup).toBeHidden();
		await expect(rows).toHaveCount(2);
		await expect(page.locator('[data-doc-deleted]')).toBeVisible();
		await expect(page.getByText('Old scan')).toHaveCount(0);

		// gone for good: after a reload, and from the notifications
		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await tab(page, 'documents').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(2);
		await tab(page, 'notifications').click();
		await expect(page.locator('[data-notification]', { hasText: 'Old scan' })).toHaveCount(0);
	});

	test('deleting a document that was open for viewing works too', async ({ page }) => {
		await page.locator('[data-document-row]').first().locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview]')).toBeVisible();
		await page.locator('[data-doc-preview-close]').click();
		await page.locator('[data-document-row]').first().locator('[data-doc-delete]').click();
		await page.locator('dialog[data-confirm-name="document"] [data-confirm-yes]').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(1);
	});

	test('a file that is not really a PDF or a picture is refused before it is uploaded', async ({ page }) => {
		await page.locator('[data-upload-input]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('this is only text') });
		await expect(page.locator('[data-upload-error]')).toContainText('cannot be opened');
		await expect(page.locator('[data-upload-chosen]')).toHaveCount(0);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
		await expect(page.locator('[data-upload-error]')).toContainText('cannot be opened');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(2);
	});

	test('a big PDF still opens after a reload', async ({ page }) => {
		const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024, 32), Buffer.from('\n%%EOF')]);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'big.pdf', mimeType: 'application/pdf', buffer: pdf });
		await page.locator('[data-upload-name]').fill('Big report');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-doc-preview] object')).toBeVisible();

		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await tab(page, 'documents').click();
		const row = page.locator('[data-document-row]', { hasText: 'Big report' });
		await expect(row.locator('[data-doc-download]')).toHaveAttribute('href', /^blob:/);
		await row.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview] object')).toBeVisible();
		await expect(page.locator('[data-doc-preview]')).not.toContainText('No preview');
	});

	test('what was uploaded is still there after a reload', async ({ page }) => {
		await page.locator('[data-upload-input]').setInputFiles({ name: 'scan.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(3);
		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await tab(page, 'documents').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(3);
	});

	test('no file, a wrong kind of file and a file that is too big are each refused with a message', async ({ page }) => {
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-error]')).toBeVisible();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'tool.zip', mimeType: 'application/zip', buffer: Buffer.from('zip') });
		await expect(page.locator('[data-upload-error]')).toBeVisible();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'huge.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
		await expect(page.locator('[data-upload-error]')).toBeVisible();
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-document-row]')).toHaveCount(2);
	});

	test('the example documents open and download as a small PDF', async ({ page }) => {
		const row = page.locator('[data-document-row]').first();
		await expect(row.locator('[data-doc-download]')).toBeVisible();
		await row.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview] object')).toBeVisible();
		await expect(page.locator('[data-doc-preview]')).not.toContainText('No preview');
	});

	test('a file with no kept preview says so', async ({ page }) => {
		// a document saved without its file, as the demonstration can leave it when the browser cleared its file storage
		await page.evaluate(() => {
			const key = 'mock-portal-data';
			const data = JSON.parse(localStorage.getItem(key) ?? 'null') ?? { documents: [], notifications: [], messages: [], calls: [] };
			data.documents.unshift({ id: 'doc-missing-file', name: 'Lost scan', type: 'document', fileName: 'lost.pdf', mime: 'application/pdf', size: 2048, uploadedAt: Date.now(), patient: '+8801680092067' });
			localStorage.setItem(key, JSON.stringify(data));
		});
		await page.reload();
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await tab(page, 'documents').click();
		await page.locator('[data-document-row]', { hasText: 'Lost scan' }).locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview]')).toContainText('No preview');
	});
});

test.describe('updating a document', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
	});

	test('Update opens a form with the current name; Cancel changes nothing, an empty name is refused', async ({ page }) => {
		const row = page.locator('[data-document-row]', { hasText: 'Prescription, October visit' });
		await row.locator('[data-doc-update]').click();
		const form = row.locator('[data-doc-edit]');
		await expect(form).toBeVisible();
		await expect(form.locator('[data-doc-edit-name]')).toHaveValue('Prescription, October visit');
		await expect(form.locator('[data-doc-edit-chosen]')).toContainText('prescription-october.pdf');
		await form.locator('[data-doc-edit-name]').fill('   ');
		await form.locator('[data-doc-edit-save]').click();
		await expect(form.locator('[data-doc-edit-error]')).toHaveText('Please give the document a name.');
		await form.locator('[data-doc-edit-cancel]').click();
		await expect(form).toHaveCount(0);
		await expect(row).toContainText('Prescription, October visit');
	});

	test('a new name, a new kind and a new file are saved, shown in the list and in the notification, and kept after a reload', async ({ page }) => {
		const row = page.locator('[data-document-row]', { hasText: 'Prescription, October visit' });
		await row.locator('[data-doc-update]').click();
		const form = row.locator('[data-doc-edit]');
		await form.locator('[data-doc-edit-name]').fill('Prescription, November visit');
		await form.locator('[data-doc-edit-type]').selectOption('report');
		await form.locator('[data-doc-edit-file]').setInputFiles({ name: 'november.png', mimeType: 'image/png', buffer: PNG });
		await expect(form.locator('[data-doc-edit-chosen]')).toContainText('november.png');
		await form.locator('[data-doc-edit-save]').click();

		await expect(page.locator('[data-doc-updated]')).toBeVisible();
		const updated = page.locator('[data-document-row]', { hasText: 'Prescription, November visit' });
		await expect(updated).toHaveCount(1);
		await expect(updated.locator('[data-doc-type]')).toHaveText('Medical report');
		await expect(page.locator('[data-mock-dashboard]').getByText('Prescription, October visit')).toHaveCount(0);

		await tab(page, 'notifications').click();
		await expect(page.locator('[data-notification]', { hasText: 'Prescription, November visit' })).toHaveCount(1);

		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await tab(page, 'documents').click();
		await expect(page.locator('[data-document-row]', { hasText: 'Prescription, November visit' })).toHaveCount(1);
	});

	test('a file that is not allowed is refused in the form', async ({ page }) => {
		const row = page.locator('[data-document-row]').first();
		await row.locator('[data-doc-update]').click();
		await row.locator('[data-doc-edit-file]').setInputFiles({ name: 'virus.exe', mimeType: 'application/x-msdownload', buffer: Buffer.from('MZ') });
		await expect(row.locator('[data-doc-edit-error]')).not.toHaveText('');
	});
});

test.describe('toasts on the patient dashboard', () => {
	test('upload, update and delete each show a toast that can be closed and goes away by itself', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		const toast = page.locator('[data-toast]');

		await page.locator('[data-upload-input]').setInputFiles({ name: 'scan.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('Toast scan');
		await page.locator('[data-upload-submit]').click();
		await expect(toast).toHaveText(/Uploaded. The doctor has been told./);
		await expect(toast).toHaveAttribute('data-toast', 'success');
		await toast.locator('[data-toast-close]').click();
		await expect(toast).toHaveCount(0);
		await page.locator('[data-doc-preview-close]').click();

		const row = page.locator('[data-document-row]', { hasText: 'Toast scan' });
		await row.locator('[data-doc-update]').click();
		await row.locator('[data-doc-edit-name]').fill('Toast scan two');
		await row.locator('[data-doc-edit-save]').click();
		await expect(toast).toHaveText(/The document was updated./);

		await page.locator('[data-document-row]', { hasText: 'Toast scan two' }).locator('[data-doc-delete]').click();
		await page.locator('dialog[data-confirm-name="document"] [data-confirm-yes]').click();
		await expect(toast.filter({ hasText: 'The document was deleted.' })).toBeVisible();
		// by itself, after a few seconds
		await expect(toast).toHaveCount(0, { timeout: 8000 });
	});

	test('the toast and its close button are Bangla on the Bangla dashboard', async ({ page }) => {
		await signInAsPatient(page, '/login?lang=bn');
		await tab(page, 'documents').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'scan.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-toast]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(page.locator('[data-toast-close]')).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('notifications', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'notifications').click();
	});

	test('lists them with a time and read or unread, and the unread one can be marked as read', async ({ page }) => {
		const unread = page.locator('[data-notification][data-read="false"]');
		await expect(unread).toHaveCount(1);
		await expect(unread.first().locator('time')).toHaveAttribute('datetime', /\d{4}-\d{2}-\d{2}/);
		await expect(tab(page, 'notifications').locator('[data-badge]')).toHaveText('1');
		await unread.first().locator('[data-notification-mark]').click();
		await expect(page.locator('[data-notification][data-read="false"]')).toHaveCount(0);
		await expect(tab(page, 'notifications').locator('[data-badge]')).toHaveCount(0);
	});

	test('a notification about a document has a View document action that opens it', async ({ page }) => {
		await page.locator('[data-notification-view]').first().click();
		await expect(section(page, 'documents')).toBeVisible();
		await expect(page.locator('[data-doc-preview]')).toBeVisible();
	});
});

test.describe('deleting a notification', () => {
	test('Delete asks first in the shared popup; Keep it changes nothing, Yes removes it for good, and the badge follows', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'notifications').click();
		const items = page.locator('[data-notification]');
		const before = await items.count();
		expect(before).toBeGreaterThan(0);
		const unreadBefore = await page.locator('[data-notification][data-read="false"]').count();
		const popup = page.locator('dialog[data-confirm-name="notification"]');

		await items.first().locator('[data-notification-delete]').click();
		await expect(popup).toBeVisible();
		await expect(popup.locator('[data-confirm-title]')).toHaveText('Delete this notification?');
		await popup.locator('[data-confirm-no]').click();
		await expect(popup).toBeHidden();
		await expect(items).toHaveCount(before);

		// the unread one (the only one to start with): after it is deleted the badge goes and the list says it is empty
		const unread = page.locator('[data-notification][data-read="false"]').first();
		await unread.locator('[data-notification-delete]').click();
		await popup.locator('[data-confirm-yes]').click();
		await expect(popup).toBeHidden();
		await expect(items).toHaveCount(before - 1);
		await expect(page.locator('[data-notification][data-read="false"]')).toHaveCount(unreadBefore - 1);
		await expect(tab(page, 'notifications').locator('[data-badge]')).toHaveCount(0);
		await expect(page.locator('[data-mock-dashboard]').getByText('No notifications.')).toBeVisible();

		await page.reload();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await tab(page, 'notifications').click();
		await expect(items).toHaveCount(before - 1);
	});
});

test.describe('talking to the doctor', () => {
	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'messages').click();
	});

	test('a video call connects, has a microphone and a camera switch, and ends', async ({ page }) => {
		await page.locator('[data-call-start="video"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'connecting');
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await expect(page.locator('[data-call-camera]')).toBeVisible();

		await expect(page.locator('[data-call-mic]')).toHaveAttribute('aria-pressed', 'true');
		await page.locator('[data-call-mic]').click();
		await expect(page.locator('[data-call-mic]')).toHaveAttribute('aria-pressed', 'false');
		await page.locator('[data-call-camera]').click();
		await expect(page.locator('[data-call-camera]')).toHaveAttribute('aria-pressed', 'false');

		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'ended');
	});

	test('an audio call has no camera switch', async ({ page }) => {
		await page.locator('[data-call-start="audio"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await expect(page.locator('[data-call-camera]')).toHaveCount(0);
		await page.locator('[data-call-end]').click();
	});

	test('a call opens over the chat and the screen goes when it ends', async ({ page }) => {
		await page.locator('[data-call-start="video"]').click();
		await expect(page.locator('[data-call-dialog]')).toBeVisible();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
	});


	test('the patient has no call history; the call icons are at the top of the chat', async ({ page }) => {
		await expect(page.locator('[data-call-history]')).toHaveCount(0);
		await expect(page.locator('[data-call-start="video"]')).toBeVisible();
		await expect(page.locator('[data-chat-panel]')).toBeVisible();
		await expect(page.locator('[data-chat-input]')).toHaveCount(1);
	});
});

test.describe('Bangla', () => {
	test('the dashboard, its menu, the upload form and the call panel are Bangla', async ({ page }) => {
		await signInAsPatient(page, '/login?lang=bn');
		await expect(page).toHaveURL(/\/bn\/patient$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('[data-portal-title]')).toHaveText(/[ঀ-৲৴-৿]/);
		for (const id of ['overview', 'documents', 'notifications', 'messages', 'profile']) await expect(tab(page, id)).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(page.locator('[data-patient-card="next"]')).toContainText(/[ঀ-৲৴-৿]/);
		await tab(page, 'documents').click();
		await expect(page.locator('[data-upload-submit]')).toHaveText(/[ঀ-৲৴-৿]/);
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-error]')).toHaveText(/[ঀ-৲৴-৿]/);
		await tab(page, 'messages').click();
		await expect(page.locator('[data-call-start="video"]')).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('profile', () => {
	const field = (page: Page, name: string) => page.locator(`[data-profile-field="${name}"]`);

	test.beforeEach(async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'profile').click();
	});

	test('shows the phone number as read only and a bar of how much is filled', async ({ page }) => {
		await expect(section(page, 'profile')).toBeVisible();
		await expect(page.locator('[data-profile-phone]')).toHaveValue(/8801680092067/);
		await expect(page.locator('[data-profile-phone]')).toHaveAttribute('readonly', '');
		await expect(page.locator('[data-profile-complete]')).toContainText('0 of 8');
	});

	test('saving keeps the details after a reload, shows a toast, and puts the name in the sidebar', async ({ page }) => {
		await field(page, 'fullName').fill('Rahim Uddin');
		await field(page, 'email').fill('rahim@example.com');
		await field(page, 'gender').selectOption('male');
		await field(page, 'bloodGroup').selectOption('O+');
		await expect(page.locator('[data-profile-unsaved]')).toBeVisible();
		await page.locator('[data-profile-save]').click();
		await expect(page.locator('[data-toast]').first()).toContainText('saved');
		await expect(page.locator('[data-portal-sidebar]')).toContainText('Rahim Uddin');
		await expect(page.locator('[data-profile-complete]')).toContainText('4 of 8');
		await page.reload();
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await tab(page, 'profile').click();
		await expect(field(page, 'fullName')).toHaveValue('Rahim Uddin');
		await expect(field(page, 'bloodGroup')).toHaveValue('O+');
	});

	test('a wrong email, birth date or emergency number is refused with a message and nothing is saved', async ({ page }) => {
		await field(page, 'email').fill('not-an-email');
		await page.locator('[data-profile-save]').click();
		await expect(page.locator('[data-profile-error]')).toContainText('name@example.com');
		await field(page, 'email').fill('');
		await field(page, 'dateOfBirth').fill('2999-01-01');
		await page.locator('[data-profile-save]').click();
		await expect(page.locator('[data-profile-error]')).toContainText('birth');
		await field(page, 'dateOfBirth').fill('');
		await field(page, 'emergencyPhone').fill('12');
		await page.locator('[data-profile-save]').click();
		await expect(page.locator('[data-profile-error]')).toContainText('digits');
		expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('portal-profile:')))).toEqual([]);
	});

	test('Undo changes puts back what was saved', async ({ page }) => {
		await field(page, 'fullName').fill('Karim');
		await page.locator('[data-profile-reset]').click();
		await expect(field(page, 'fullName')).toHaveValue('');
		await expect(page.locator('[data-profile-reset]')).toBeDisabled();
	});

	test('in Bangla the page is Bangla', async ({ page }) => {
		await signInAsPatient(page, '/login?lang=bn');
		await tab(page, 'profile').click();
		await expect(page.locator('[data-profile-save]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(page.locator('[data-profile-complete]')).toHaveText(/[ঀ-৲৴-৿]/);
		await field(page, 'email').fill('bad');
		await page.locator('[data-profile-save]').click();
		await expect(page.locator('[data-profile-error]')).toHaveText(/[ঀ-৲৴-৿]/);
	});
});

test.describe('fits every screen', () => {
	for (const width of WIDTHS) {
		test(`${width}px: every section fits without scrolling sideways`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await signInAsPatient(page);
			for (const id of ['overview', 'documents', 'notifications', 'messages', 'profile']) {
				// below the large breakpoint the menu is a drawer: open it first
				if (width < 1024) await page.locator('[data-portal-menu-toggle]').click();
				await tab(page, id).click();
				await page.evaluate(() => document.fonts.ready);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${id} at ${width}px`).toBeLessThanOrEqual(0);
				// below the large breakpoint the chat fills the screen: its arrow goes back
				if (id === 'messages' && width < 1024) await section(page, 'messages').locator('[data-thread-back]').click();
			}
		});
	}

	for (const width of [768, 425, 375, 320]) {
		test(`${width}px: the menu is a drawer like the doctor dashboard, with a bar at the top`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await signInAsPatient(page);
			await expect(page.locator('[data-mobile-bar]')).toBeVisible();
			await expect(tab(page, 'documents')).toBeHidden();
			await page.locator('[data-portal-menu-toggle]').click();
			const drawer = page.locator('[data-portal-sidebar]');
			await expect(tab(page, 'documents')).toBeVisible();
			// The drawer slides in, so wait until it has stopped before measuring it.
			await expect.poll(async () => (await drawer.boundingBox())!.x).toBeGreaterThanOrEqual(0);
			const box = (await drawer.boundingBox())!;
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.width).toBeLessThanOrEqual(Math.min(width * 0.86, 320) + 1);
			expect(box.y + box.height).toBeLessThanOrEqual(800 + 1);
			// everything in the drawer is reachable: language, back to site, sign out
			await expect(page.locator('[data-mock-sign-out]')).toBeVisible();
			await expect(page.locator('[data-portal-home]')).toBeVisible();
			await page.locator('[data-portal-menu-close]').click();
			await expect(tab(page, 'documents')).toBeHidden();
			await page.locator('[data-portal-menu-toggle]').click();
			await page.keyboard.press('Escape');
			await expect(tab(page, 'documents')).toBeHidden();
			await page.locator('[data-portal-menu-toggle]').click();
			await page.locator('[data-portal-menu-backdrop]').click({ position: { x: width - 5, y: 400 } });
			await expect(tab(page, 'documents')).toBeHidden();
			await page.locator('[data-portal-menu-toggle]').click();
			await tab(page, 'documents').click();
			await expect(page.locator('[data-portal-section="documents"]')).toBeVisible();
			await expect(tab(page, 'documents')).toBeHidden();
		});
	}

	test('on a large screen there is no top bar and the sidebar is always there', async ({ page }) => {
		await page.setViewportSize({ width: 1024, height: 800 });
		await signInAsPatient(page);
		await expect(page.locator('[data-mobile-bar]')).toBeHidden();
		await expect(tab(page, 'documents')).toBeVisible();
	});
});

test.describe('the doctor sees what the patient does (Patient Care page)', () => {
	const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
	const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';

	async function doctorOpens(page: Page) {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'Patient Care', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/patient-care$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Patient Care');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	}

	test('a document the patient uploads shows for the doctor, with who sent it, a preview, a download and an unread mark', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'ecg.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('ECG picture');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();

		await doctorOpens(page);
		const row = page.locator('[data-document-row]', { hasText: 'ECG picture' });
		await expect(row).toBeVisible();
		await expect(row).toContainText('+8801680092067');
		await expect(row.locator('[data-doc-download]')).toHaveAttribute('download', 'ecg.png');
		await row.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview] img')).toBeVisible();
		await page.locator('[data-doc-preview-close]').click();
		// the doctor cannot upload for a patient from here
		await expect(page.locator('[data-upload-zone]')).toHaveCount(0);
		await expect(page.locator('[data-doc-delete]')).toHaveCount(0);

		// the Notifications tab is gone from Patient Care: it is its own item in the menu
		await expect(page.locator('[data-care-tab="notifications"]')).toHaveCount(0);
		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'Notifications', exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard\/notifications$/);
		await expect(page.locator('[data-dashboard-page-header] h1')).toHaveText('Notifications');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		const unread = page.locator('[data-notification][data-read="false"]', { hasText: 'ECG picture' });
		await expect(unread).toHaveCount(1);
		await expect(page.locator('[data-dashboard-sidebar] [data-nav-badge="notifications"]')).toBeVisible();
		await unread.locator('[data-notification-mark]').click();
		await expect(page.locator('[data-notification][data-read="false"]', { hasText: 'ECG picture' })).toHaveCount(0);
	});

	test('a click on a patient card shows only that patient\'s documents, and Show all brings everyone back', async ({ page }) => {
		// Stacy Mitchell's phone is the number the sample patient signs in with.
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'sugar.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('Stacy sugar chart');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();

		await doctorOpens(page);
		const rows = page.locator('[data-document-row]');
		const everyone = await rows.count();
		expect(everyone).toBeGreaterThan(1);
		const stacy = page.locator('[data-care-patient]', { hasText: 'Stacy Mitchell' });
		await stacy.click();
		await expect(stacy).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByRole('heading', { name: "Stacy Mitchell's documents" })).toBeVisible();
		await expect(rows).toHaveCount(1);
		await expect(rows.first()).toContainText('Stacy sugar chart');

		// Another patient with nothing uploaded: an empty list that says so.
		const robert = page.locator('[data-care-patient]', { hasText: 'Robert Hayes' });
		await robert.click();
		await expect(stacy).toHaveAttribute('aria-pressed', 'false');
		await expect(rows).toHaveCount(0);
		await expect(page.locator('[data-care-documents]')).toContainText('Robert Hayes has no documents yet.');

		// Show all documents, or a second click on the chosen card, shows everyone's again.
		await page.locator('[data-care-show-all]').click();
		await expect(rows).toHaveCount(everyone);
		await expect(page.locator('[data-care-show-all]')).toHaveCount(0);
		await stacy.press('Enter');
		await expect(rows).toHaveCount(1);
		await stacy.click();
		await expect(rows).toHaveCount(everyone);

		// The name still opens the patient's record.
		await stacy.getByRole('link', { name: 'Stacy Mitchell' }).click();
		await expect(page).toHaveURL(/\/dashboard\/patients\//);
	});

	test('the doctor menu shows the number of new patient notifications on Notifications, and it goes when they are read', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'lab.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('Lab picture');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();

		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
		const badge = page.locator('[data-dashboard-sidebar] [data-nav-badge="notifications"]');
		await expect(badge).toBeVisible();
		expect(Number(await badge.textContent())).toBeGreaterThanOrEqual(1);
		await expect(page.locator('[data-dashboard-sidebar] [data-dashboard-nav-item]', { hasText: 'Notifications' })).toContainText(/\d/);

		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: 'Notifications', exact: true }).click();
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-notifications-mark-all]').click();
		await expect(page.locator('[data-dashboard-sidebar] [data-nav-badge="notifications"]')).toBeHidden();
		await page.reload();
		await expect(page.locator('[data-dashboard-sidebar] [data-nav-badge="notifications"]')).toBeHidden();
	});

	test('a big PDF the patient uploaded opens for the doctor too', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024, 32), Buffer.from('\n%%EOF')]);
		await page.locator('[data-upload-input]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: pdf });
		await page.locator('[data-upload-name]').fill('Doctor can read this');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-upload-success]')).toBeVisible();

		await doctorOpens(page);
		const row = page.locator('[data-document-row]', { hasText: 'Doctor can read this' });
		await expect(row.locator('[data-doc-download]')).toHaveAttribute('href', /^blob:/);
		await row.locator('[data-doc-view]').click();
		await expect(page.locator('[data-doc-preview] object')).toBeVisible();
		await expect(page.locator('[data-doc-preview]')).not.toContainText('No preview');
	});

	test('the doctor calls start from the top of the chat on the Messages page, not on Patient Care', async ({ page }) => {
		await doctorOpens(page);
		await expect(page.locator('[data-call-panel]')).toHaveCount(0);
		await expect(page.locator('[data-care-tab]')).toHaveCount(0);
		await page.goto('/dashboard/messages');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await expect(page.locator('[data-call-start="video"]')).toBeVisible();
		await page.locator('[data-call-start="audio"]').click();
		await expect(page.locator('[data-call-status]')).toHaveAttribute('data-status', 'in-call');
		await page.locator('[data-call-end]').click();
		await expect(page.locator('[data-call-dialog]')).toBeHidden();
	});
});

test.describe('profile photo', () => {
	test.beforeEach(async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signInAsPatient(page);
	});

	test('a photo is added from the picture or the link, shows in the sidebar, stays after a reload, and can be removed', async ({ page }) => {
		const avatar = page.locator('[data-portal-avatar]');
		await expect(avatar).toHaveAttribute('data-has-photo', 'false');
		expect(await avatar.evaluate((el) => getComputedStyle(el).cursor)).toBe('pointer');
		await expect(avatar).toHaveAttribute('aria-label', 'Add your photo');
		await expect(page.locator('[data-photo-remove]')).toHaveCount(0);
		await expect(page.locator('[data-photo-add]')).toHaveCount(0);

		await page.locator('[data-photo-input]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
		await expect(avatar).toHaveAttribute('data-has-photo', 'true');
		await expect(avatar.locator('img')).toHaveAttribute('src', /^data:image\/jpeg/);
		await expect(avatar).toHaveAttribute('aria-label', 'Change photo');
		await expect(page.locator('[data-photo-remove]')).toHaveAttribute('aria-label', 'Remove photo');

		await page.reload();
		await expect(page.locator('[data-portal-avatar]')).toHaveAttribute('data-has-photo', 'true');

		await page.locator('[data-photo-remove]').click();
		await expect(page.locator('[data-portal-avatar]')).toHaveAttribute('data-has-photo', 'false');
		await page.reload();
		await expect(page.locator('[data-portal-avatar]')).toHaveAttribute('data-has-photo', 'false');
	});

	test('a picture is square in the circle, and a wrong kind or too big a file is refused with a message', async ({ page }) => {
		await page.locator('[data-photo-input]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
		const box = (await page.locator('[data-portal-avatar]').boundingBox())!;
		expect(Math.round(box.width)).toBe(Math.round(box.height));

		await page.locator('[data-photo-input]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
		await expect(page.locator('[data-photo-error]')).toContainText('JPG, PNG or WebP');
		await page.locator('[data-photo-input]').setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
		await expect(page.locator('[data-photo-error]')).toContainText('5 MB');
	});

	test('in Bangla the photo words are Bangla', async ({ page }) => {
		await signInAsPatient(page, '/login?lang=bn');
		await expect(page.locator('[data-portal-avatar]')).toHaveAttribute('aria-label', 'আপনার ছবি দিন');
	});
});

test('the photo circle shows a camera strip while the mouse is over it, and nothing at rest', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await signInAsPatient(page);
	const strip = page.locator('[data-photo-hover]');
	await page.mouse.move(1, 1);
	await expect.poll(() => strip.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
	await page.locator('[data-portal-avatar]').hover();
	await expect.poll(() => strip.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test.describe('documents and the chat, and the number of new messages', () => {
	const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
	const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
	const doctorBadge = (page: Page) => page.locator('[data-dashboard-sidebar] [data-nav-badge="messages"]');
	const patientBadge = (page: Page) => tab(page, 'messages').locator('[data-badge]');

	async function doctorSignsIn(page: Page) {
		await page.goto('/login?method=email');
		await page.fill('input[name=email]', EMAIL);
		await page.fill('input[name=password]', PASSWORD);
		await page.click('[data-login-submit]');
		await expect(page).toHaveURL(/\/dashboard$/);
	}

	test('a document uploaded on the Documents page is listed there only: nothing appears in the chat', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'documents').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'xray.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-upload-name]').fill('Chest x-ray');
		await page.locator('[data-upload-submit]').click();
		await expect(page.locator('[data-document-row]', { hasText: 'Chest x-ray' })).toBeVisible();
		// The new document opens in the preview; close it.
		await page.locator('[data-doc-preview-close]').click();
		await tab(page, 'messages').click();
		await expect(section(page, 'messages').locator('[data-chat-message]').first()).toBeVisible();
		await expect(section(page, 'messages').locator('[data-chat-document]', { hasText: 'Chest x-ray' })).toHaveCount(0);

		await doctorSignsIn(page);
		await expect(doctorBadge(page)).toBeHidden();
		await page.goto('/dashboard/messages');
		await expect(page.locator('[data-chat-document]', { hasText: 'Chest x-ray' })).toHaveCount(0);
	});

	test('a document sent in the chat shows in the chat and under Documents, and counts as a new message for the doctor', async ({ page }) => {
		await signInAsPatient(page);
		await tab(page, 'messages').click();
		await page.locator('[data-chat-attach]').click();
		await page.locator('[data-attach-file]').setInputFiles({ name: 'sugar.png', mimeType: 'image/png', buffer: PNG });
		await page.locator('[data-attach-name]').fill('Sugar diary');
		await page.locator('[data-attach-submit]').click();
		await expect(section(page, 'messages').locator('[data-chat-document]', { hasText: 'Sugar diary' })).toBeVisible();
		await tab(page, 'documents').click();
		await expect(page.locator('[data-document-row]', { hasText: 'Sugar diary' })).toBeVisible();

		await doctorSignsIn(page);
		await expect(doctorBadge(page)).toHaveText('1');
	});

	test('Messages in the menu shows how many new messages came, for the doctor and for the patient, and clears when the chat is opened', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await signInAsPatient(page);
		await tab(page, 'messages').click();
		for (const words of ['Hello doctor.', 'My sugar is 9 today.', 'Should I change the dose?']) {
			await page.locator('[data-chat-input]').fill(words);
			await page.locator('[data-chat-send]').click();
		}

		await doctorSignsIn(page);
		await expect(doctorBadge(page)).toHaveText('3');
		// Opening Messages opens the newest chat on a wide screen: read, so the number goes.
		await page.locator('[data-dashboard-sidebar]').getByRole('link', { name: /Messages/ }).click();
		await expect(page).toHaveURL(/\/dashboard\/messages$/);
		await expect(page.locator('[data-chat-message]', { hasText: 'Should I change the dose?' })).toBeVisible();
		await expect(doctorBadge(page)).toBeHidden();
		for (const words of ['Keep the same dose.', 'We will check on Monday.']) {
			await page.locator('[data-chat-input]').fill(words);
			await page.locator('[data-chat-send]').click();
			await expect(page.locator('[data-chat-message]', { hasText: words })).toBeVisible();
		}

		// The patient signs in on the same browser (the doctor signed out).
		await page.context().clearCookies();
		await signInAsPatient(page);
		await expect(patientBadge(page)).toHaveText('2');
		await tab(page, 'messages').click();
		await expect(section(page, 'messages').locator('[data-chat-message]', { hasText: 'Keep the same dose' })).toBeVisible();
		await expect(patientBadge(page)).toHaveCount(0);
	});
});
