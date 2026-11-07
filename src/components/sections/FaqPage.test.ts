import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { FAQ_LAYOUT, FAQ_PAGE_ITEMS, FAQ_PAGE_TITLE } from '../../lib/faq/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'FaqPage.svelte'), 'utf8');

describe('FaqPage', () => {
	test('renders mist title and slate FAQ cards', () => {
		expect(source).toContain('id={FAQ_LAYOUT.pageSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('FAQ_PAGE_TITLE');
		expect(source).toContain('FAQ_PAGE_ITEMS');
		expect(source).toContain('bg-feature');
		expect(FAQ_PAGE_TITLE).toBe("Have Questions? We're Here to Help");
		expect(FAQ_PAGE_ITEMS).toHaveLength(10);
		expect(FAQ_LAYOUT.pageSectionId).toBe('faq-page');
	});
});
