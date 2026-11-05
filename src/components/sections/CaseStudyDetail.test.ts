import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CASE_STUDIES_LAYOUT, CASE_STUDIES_PAGE_PATH } from '../../lib/case-studies/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'CaseStudyDetail.astro'), 'utf8');

describe('CaseStudyDetail', () => {
	test('renders mist title, hero, sections, and treatment plan', () => {
		expect(source).toContain('id={CASE_STUDIES_LAYOUT.detailSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('href={CASE_STUDIES_PAGE_PATH}');
		expect(source).toContain('Back to Case Study');
		expect(source).toContain('study.sections');
		expect(source).toContain('study.plan');
		expect(source).toContain('study.plan.lead');
		expect(source).toContain('section.more');
		expect(source).toContain('study.closing');
		expect(source).toContain('aspect-[2.05/1]');
		expect(source).toContain('aspect-[6/5]');
		expect(CASE_STUDIES_LAYOUT.detailSectionId).toBe('case-study-detail');
		expect(CASE_STUDIES_PAGE_PATH).toBe('/case-study');
	});
});
