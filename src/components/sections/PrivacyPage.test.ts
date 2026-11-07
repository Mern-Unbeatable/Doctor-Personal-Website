import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { PRIVACY_PAGE_PATH, PRIVACY_PAGE_TITLE, PRIVACY_SECTIONS } from '../../lib/privacy/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'PrivacyPage.astro'), 'utf8');

describe('PrivacyPage', () => {
	test('renders mist title, intro, and policy sections', () => {
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('PRIVACY_PAGE_TITLE');
		expect(source).toContain('PRIVACY_INTRO');
		expect(source).toContain('PRIVACY_SECTIONS');
		expect(PRIVACY_PAGE_TITLE).toBe('Privacy Policy');
		expect(PRIVACY_PAGE_PATH).toBe('/privacy');
		expect(PRIVACY_SECTIONS).toHaveLength(5);
	});
});
