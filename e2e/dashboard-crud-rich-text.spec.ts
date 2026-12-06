import { expect, test, type Locator, type Page } from '@playwright/test';
import { fillRich, richBox } from './rich-text-helper';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { signInAs } from './sign-in';

/**
 * The rich text editor of the website forms: the full editor on the blog, the small one on long fields of fixed page
 * sections, plain text boxes everywhere else. Text is cleaned on the server and drawn in the site's own styles.
 */

const dataDir = path.join(process.cwd(), 'data');
const filesBefore = new Set(existsSync(dataDir) ? readdirSync(dataDir) : []);
const MARK = `E2E ${Date.now().toString(36)}`;

test.describe.configure({ mode: 'serial' });

test.afterAll(() => {
	if (existsSync(dataDir)) for (const file of readdirSync(dataDir)) if (!filesBefore.has(file)) rmSync(path.join(dataDir, file), { force: true });
});

async function signIn(page: Page) {
	await signInAs(page, 'doctor');
	await expect(page).toHaveURL(/\/dashboard$/);
}

const field = (page: Page, key: string) => page.locator(`[data-field][data-key="${key}"]`).first();
/** The buttons of a field's toolbar, once its editor has loaded. */
async function labelsIn(scope: Locator): Promise<(string | null)[]> {
	await expect(scope.locator('.ProseMirror').first()).toBeVisible();
	return scope.locator('[role="toolbar"] button').evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
}
const toolbarLabels = (page: Page, key: string) => labelsIn(field(page, key));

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
		await page.locator('[data-en-panel] [data-field][data-key="splitSections"] > [data-repeater] > [data-add]').click();
		const split = page.locator('[data-en-panel] [data-field][data-key="splitSections"] [data-item]').first();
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

		for (const [url, key] of [['/dashboard/services/general-medicine', 'paragraphs'], ['/dashboard/services/general-medicine', 'approach'], ['/dashboard/expertise/hypertension', 'intro']] as const) {
			const response = await page.goto(url);
			if (response?.status() === 404) continue;
			expect(await toolbarLabels(page, key), `${url} ${key}`).toEqual(mini);
		}
		// Plain forms have no editor at all.
		for (const url of ['/dashboard/reviews/new', '/dashboard/fees/new', '/dashboard/chambers/new', '/dashboard/videos/new']) {
			await page.goto(url);
			await expect(page.locator('[data-rich-editor]'), url).toHaveCount(0);
		}
	});
});

test.describe('saving and showing rich text', () => {
	const question = `${MARK} can I come by bus?`;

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
		for (const url of ['/dashboard/about', '/dashboard/blog/diabetes-prevention', '/dashboard/blog/diabetes-prevention?lang=bn', '/dashboard/services/general-medicine?lang=bn', '/dashboard/videos/new']) {
			await page.goto(url);
			await expect(page.getByText(/description/i).filter({ visible: true }), url).toHaveCount(0);
			await expect(page.locator('input[data-image-alt]:not([type="hidden"])'), url).toHaveCount(0);
		}
		// the description saved before stays with the picture
		await page.goto('/dashboard/about');
		await expect(page.locator('[data-image-alt]').first()).toHaveValue(/Dr\. Thomas/);
	});
});
