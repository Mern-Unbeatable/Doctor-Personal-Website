import { expect, test, type Locator, type Page } from '@playwright/test';
import { fillRich, richBox } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * The rich text editor of the website forms: the full editor on the blog, the small one on long fields of fixed page
 * sections, plain text boxes everywhere else. Text is cleaned on the server and drawn in the site's own styles.
 */

const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);
const MARK = `E2E ${Date.now().toString(36)}`;

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (existsSync(dataDir)) for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

async function signIn(page: Page) {
	await page.goto('/login?method=email');
	await page.fill('input[name=email]', EMAIL);
	await page.fill('input[name=password]', PASSWORD);
	await page.click('[data-login-submit]');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const field = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"]`).first();
/** The buttons of a field's toolbar, once its editor has loaded. */
async function labelsIn(scope: Locator): Promise<(string | null)[]> {
	await expect(scope.locator('.ProseMirror').first()).toBeVisible();
	return scope.locator('[role="toolbar"] button').evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
}
const toolbarLabels = (page: Page, key: string) => labelsIn(field(page, key));

async function deleteFaq(page: Page, question: string) {
	await page.goto('/dashboard/faq');
	await page.fill('[data-filter-search]', question);
	await page.locator('[data-record-row]', { hasText: question }).locator('[data-delete]').click();
	await page.locator('[data-confirm-yes]').click();
	await expect(page.locator('[data-record-row]', { hasText: question })).toHaveCount(0);
}

test.describe('which editor each form gets', () => {
	test('the blog has the full editor, with no way to change fonts, colours or sizes', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/blog/new');
		expect(await toolbarLabels(page, 'intro')).toEqual([
			'Bold', 'Italic', 'Underline', 'Strikethrough', 'Quote', 'Bulleted list', 'Numbered list',
			'Align left', 'Align center', 'Align right', 'Align justify', 'Link', 'Picture', 'Preview',
		]);
		await expect(field(page, 'intro').locator('select[aria-label="Paragraph or heading"] option')).toHaveText(['Paragraph', 'Heading', 'Subheading']);
		// Headings and preview: the preview shows the words the way the site will.
		const box = richBox(field(page, 'intro'));
		await box.click();
		await page.keyboard.insertText('Warning signs');
		await field(page, 'intro').locator('select[aria-label="Paragraph or heading"]').selectOption('h2');
		await expect(box.locator('h2')).toHaveText('Warning signs');
		await field(page, 'intro').getByRole('button', { name: 'Preview' }).click();
		await expect(field(page, 'intro').locator('[data-rich-preview] h2')).toHaveText('Warning signs');
		await expect(box).toBeHidden();
		await expect(field(page, 'intro').getByRole('button', { name: 'Bold' })).toBeDisabled();
		// The picture is uploaded, never pasted as an address, and there is no description box.
		await field(page, 'intro').getByRole('button', { name: 'Preview' }).click();
		await field(page, 'intro').getByRole('button', { name: 'Picture' }).click();
		await expect(field(page, 'intro').getByText('Upload picture')).toBeVisible();
		await expect(field(page, 'intro').getByRole('textbox')).toHaveCount(1); // only the editor itself
		// The blog's image + list sections keep their plain inputs.
		await page.locator('[data-field][data-key="splitSections"] > [data-repeater] > [data-add]').click();
		const split = page.locator('[data-field][data-key="splitSections"] [data-item]').first();
		await expect(split.locator('[data-field][data-key="lead"] input[data-input]')).toBeVisible();
		await expect(split.locator('.rich-editor')).toHaveCount(0);
	});

	test('long fields of fixed sections get the small editor; short fields stay plain inputs', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies/diabetes-management');
		const mini = ['Bold', 'Italic', 'Bulleted list', 'Numbered list', 'Link'];
		const sections = page.locator('[data-field][data-key="sections"] [data-item]').first();
		// Text and More text are one editor now: both paragraphs are in it, and there is no second box.
		expect(await labelsIn(sections.locator('[data-field][data-key="body"]'))).toEqual(mini);
		await expect(richBox(sections.locator('[data-field][data-key="body"]')).locator('p')).toHaveCount(2);
		await expect(sections.locator('[data-field][data-key="more"]')).toHaveCount(0);
		const plan = page.locator('[data-field][data-key="plan"]');
		expect(await labelsIn(plan.locator('[data-field][data-key="lead"]'))).toEqual(mini);
		await expect(sections.locator('[data-field][data-key="heading"] input[data-input]')).toBeVisible();
		await expect(plan.locator('[data-lines-editor] [data-line]').first()).toBeVisible();

		for (const [url, key] of [['/dashboard/faq/new', 'answer'], ['/dashboard/services/general-medicine', 'paragraphs'], ['/dashboard/services/general-medicine', 'approach'], ['/dashboard/expertise/hypertension', 'intro']] as const) {
			const response = await page.goto(url);
			if (response?.status() === 404) continue;
			expect(await toolbarLabels(page, key), `${url} ${key}`).toEqual(mini);
		}
		// Plain forms have no editor at all.
		for (const url of ['/dashboard/reviews/new', '/dashboard/fees/new', '/dashboard/chambers/new', '/dashboard/videos/new', '/dashboard/featured-services/new']) {
			await page.goto(url);
			await expect(page.locator('[data-rich-editor]'), url).toHaveCount(0);
		}
	});
});

test.describe('saving and showing rich text', () => {
	const question = `${MARK} can I come by bus?`;

	test('"required" treats an empty editor as empty', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/new');
		await field(page, 'question').locator('[data-input]').fill(question);
		await richBox(field(page, 'answer')).click();
		await page.click('[data-save]');
		await expect(field(page, 'answer').locator('[data-error]')).toHaveText('Answer is required.');
		await expect(page).toHaveURL(/\/dashboard\/faq\/new$/);
	});

	test('bold, a list and a link are saved and drawn in the site styles', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/new');
		await field(page, 'question').locator('[data-input]').fill(question);
		const answer = field(page, 'answer');
		await fillRich(answer, 'Yes, bus 12 stops outside.');
		const box = richBox(answer);
		// bold the word "Yes"
		await box.press('ControlOrMeta+Home');
		await box.press('Shift+ArrowRight');
		await box.press('Shift+ArrowRight');
		await box.press('Shift+ArrowRight');
		await answer.getByRole('button', { name: 'Bold' }).click();
		await expect(box.locator('strong')).toHaveText('Yes');
		// a bulleted list of two stops
		await box.press('ControlOrMeta+End');
		await box.press('Enter');
		await answer.getByRole('button', { name: 'Bulleted list' }).click();
		await page.keyboard.insertText('Main road');
		await box.press('Enter');
		await page.keyboard.insertText('Station');
		// a link on the word "Station"
		await box.press('Shift+Home');
		await answer.getByRole('button', { name: 'Link' }).click();
		await answer.getByRole('textbox', { name: 'Link address' }).fill('example.com/bus');
		await answer.locator('[data-apply]').click();
		await expect(box.locator('a')).toHaveAttribute('href', 'https://example.com/bus');

		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/faq$/);
		// the list column shows words, not tags
		await page.fill('[data-filter-search]', question);
		const row = page.locator('[data-record-row]', { hasText: question });
		await expect(row).toContainText('Yes, bus 12 stops outside. Main road Station');
		await expect(row).not.toContainText('<');

		await page.goto('/faq');
		const item = page.locator('details', { hasText: question });
		await item.evaluate((details: HTMLDetailsElement) => (details.open = true));
		const shown = item.locator('.rich-text');
		await expect(shown.locator('strong')).toHaveText('Yes');
		await expect(shown.locator('ul > li')).toHaveText(['Main road', 'Station']);
		await expect(shown.locator('a')).toHaveAttribute('rel', 'noopener');
		// the answer keeps the FAQ's own font
		const fonts = await shown.evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el.querySelector('li')!).fontFamily]);
		expect(fonts[1]).toBe(fonts[0]);
	});

	test('Bangla is typed and shown in its own tab', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq');
		await page.fill('[data-filter-search]', question);
		await page.locator('[data-record-row]', { hasText: question }).locator('[data-edit]').click();
		await page.locator('[data-language-tab="bn"]').click();
		await expect(page).toHaveURL(/lang=bn/);
		await field(page, 'question').locator('[data-input]').fill('বাসে আসা যায় কি?');
		await fillRich(field(page, 'answer'), 'হ্যাঁ, ১২ নম্বর বাস সামনে থামে।');
		await page.click('[data-save]');
		await expect(page.locator('[data-toast]')).toContainText('Bangla version saved');
		await page.goto('/bn/faq');
		const item = page.locator('details', { hasText: 'বাসে আসা যায় কি?' });
		await item.evaluate((details: HTMLDetailsElement) => (details.open = true));
		await expect(item.getByText('হ্যাঁ, ১২ নম্বর বাস সামনে থামে।')).toBeVisible();
		await deleteFaq(page, question);
	});

	test('pasted Word or Google Docs text arrives as plain text', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/faq/new');
		const box = richBox(field(page, 'answer'));
		await box.click();
		await box.evaluate((el) => {
			const data = new DataTransfer();
			data.setData('text/html', '<p class="MsoNormal" style="font-family:Comic Sans MS;color:red"><span style="font-size:30px">Pasted words</span></p>');
			data.setData('text/plain', 'Pasted words');
			el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
		});
		await expect(box).toHaveText('Pasted words');
		const saved = await field(page, 'answer').locator('textarea[data-input]').inputValue();
		expect(saved).toBe('<p>Pasted words</p>');
	});

	test('the server removes scripts, styles and unsafe links, whatever is sent', async ({ page }) => {
		await signIn(page);
		const sneaky = `${MARK} sneaky?`;
		const response = await page.request.post('/api/admin/faq', {
			headers: { 'X-Requested-With': 'dashboard' },
			data: { question: sneaky, answer: '<p style="color:red" onmouseover="x()">Hi<script>alert(1)</script> <a href="javascript:alert(1)">there</a> <span style="font-size:40px">big</span></p>' },
		});
		expect(response.status()).toBe(201);
		const { item } = (await response.json()) as { item: { answer: string } };
		expect(item.answer).toBe('<p>Hi there big</p>');
		await deleteFaq(page, sneaky);
	});
});

test.describe('old records', () => {
	test('a case study saved before the editor still shows its plain paragraphs as before', async ({ page }) => {
		await page.goto('/case-study/comprehensive-diabetes-management');
		const first = page.getByText('The patient came in with rising home glucose readings', { exact: false }).first();
		await expect(first).toBeVisible();
		expect(await first.evaluate((el) => el.tagName)).toBe('P');
		await expect(first).not.toHaveClass(/rich-text/);
	});
});

test.describe('one editor for two paragraphs that the page shows apart', () => {
	test('the first paragraph and the rest land in their usual places on the case study page', async ({ page }) => {
		await signIn(page);
		await page.goto('/dashboard/case-studies/diabetes-management');
		const body = page.locator('[data-field][data-key="sections"] [data-item]').first().locator('[data-field][data-key="body"]');
		await fillRich(body, `${MARK} first paragraph.\n\n${MARK} second paragraph.`);
		await page.click('[data-save]');
		await expect(page).toHaveURL(/\/dashboard\/case-studies$/);

		await page.goto('/case-study/comprehensive-diabetes-management');
		const section = page.locator('section', { has: page.getByRole('heading', { name: 'Patient Background' }) }).first();
		// the same two paragraphs with the same classes as before: nothing on the page changed but the words
		const paragraphs = section.locator(':scope > p');
		await expect(paragraphs).toHaveText([`${MARK} first paragraph.`, `${MARK} second paragraph.`]);
		const classes = await paragraphs.evaluateAll((all) => all.map((p) => p.className.replace(' rich-text', '')));
		expect(classes[0]).toBe(classes[1]);
		expect(classes[0]).toContain('mt-3');
	});
});

test.describe('no picture description boxes', () => {
	test('no form shows a box for the picture description, and the saved one is kept', async ({ page }) => {
		await signIn(page);
		for (const url of ['/dashboard/about', '/dashboard/blog/diabetes-prevention', '/dashboard/blog/diabetes-prevention?lang=bn', '/dashboard/services/general-medicine?lang=bn', '/dashboard/videos/new', '/dashboard/featured-services/new']) {
			await page.goto(url);
			await expect(page.getByText(/description/i).filter({ visible: true }), url).toHaveCount(0);
			await expect(page.locator('input[data-image-alt]:not([type="hidden"])'), url).toHaveCount(0);
		}
		// the description saved before stays with the picture
		await page.goto('/dashboard/about');
		await expect(page.locator('[data-image-alt]').first()).toHaveValue(/Dr\. Thomas/);
	});
});
