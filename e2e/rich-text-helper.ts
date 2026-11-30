import { expect, type Locator } from '@playwright/test';

/**
 * Types into a rich text field of a dashboard form (see src/scripts/rich-editor.ts), replacing what is there.
 * `field` is the field's wrapper ([data-field]) or anything inside it. A blank line starts a new paragraph.
 */
export async function fillRich(field: Locator, text: string): Promise<void> {
	const box = field.locator('.ProseMirror').first();
	await expect(box).toBeVisible();
	await box.click();
	await box.press('ControlOrMeta+a');
	await box.press('Delete');
	const paragraphs = text.split(/\n\s*\n/);
	for (const [index, paragraph] of paragraphs.entries()) {
		if (index > 0) await box.press('Enter');
		if (paragraph) await box.page().keyboard.insertText(paragraph);
	}
}

/** The words a rich text field shows. */
export function richBox(field: Locator): Locator {
	return field.locator('.ProseMirror').first();
}
