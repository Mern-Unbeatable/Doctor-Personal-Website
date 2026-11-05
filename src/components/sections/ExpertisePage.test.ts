import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { EXPERTISE_LAYOUT, EXPERTISE_PAGE_CARDS } from '../../lib/expertise/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ExpertisePage.astro'), 'utf8');

describe('ExpertisePage', () => {
	test('renders mist title and six expertise cards', () => {
		expect(source).toContain('EXPERTISE_PAGE_CARDS');
		expect(source).toContain('id={EXPERTISE_LAYOUT.pageSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('min-[1020px]:grid-cols-3');
		expect(EXPERTISE_LAYOUT.pageSectionId).toBe('expertise-page');
		expect(EXPERTISE_PAGE_CARDS).toHaveLength(6);
	});
});
