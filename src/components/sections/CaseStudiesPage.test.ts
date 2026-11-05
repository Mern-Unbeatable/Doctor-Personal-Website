import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CASE_STUDIES_LAYOUT, CASE_STUDIES_PAGE } from '../../lib/case-studies/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'CaseStudiesPage.astro'), 'utf8');

describe('CaseStudiesPage', () => {
	test('renders mist title, four cards, and Show More', () => {
		expect(source).toContain('CASE_STUDIES_PAGE');
		expect(source).toContain('id={CASE_STUDIES_LAYOUT.pageSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('text-center');
		expect(source).toContain('min-[768px]:grid-cols-2');
		expect(source).toContain('CASE_STUDIES_SHOW_MORE');
		expect(CASE_STUDIES_LAYOUT.pageSectionId).toBe('case-study-page');
		expect(CASE_STUDIES_PAGE).toHaveLength(4);
	});
});
