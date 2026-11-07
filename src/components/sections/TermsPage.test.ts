import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { TERMS_PAGE_PATH, TERMS_PAGE_TITLE, TERMS_SECTIONS } from '../../lib/terms/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'TermsPage.astro'), 'utf8');

describe('TermsPage', () => {
	test('renders mist title and term sections', () => {
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('TERMS_PAGE_TITLE');
		expect(source).toContain('TERMS_SECTIONS');
		expect(TERMS_PAGE_TITLE).toBe('Terms & Conditions');
		expect(TERMS_PAGE_PATH).toBe('/terms');
		expect(TERMS_SECTIONS.length).toBeGreaterThanOrEqual(6);
	});
});
