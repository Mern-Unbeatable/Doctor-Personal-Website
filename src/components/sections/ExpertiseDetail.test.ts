import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { EXPERTISE_LAYOUT, EXPERTISE_PAGE_PATH } from '../../lib/expertise/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ExpertiseDetail.astro'), 'utf8');

describe('ExpertiseDetail', () => {
	test('renders mist title, hero image, intro, and sections', () => {
		expect(source).toContain('id={EXPERTISE_LAYOUT.detailSectionId}');
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
		expect(source).toContain('item.intro');
		expect(source).toContain('item.sections');
		expect(source).toContain('item.splits');
		expect(source).toContain('split.lead');
		expect(source).toContain('split.closing');
		expect(source).toContain('min-[1020px]:justify-between');
		expect(source).toContain('min-[1020px]:max-w-[36rem]');
		expect(source).toContain('aspect-[6/5]');
		expect(source).toContain('href={EXPERTISE_PAGE_PATH}');
		expect(source).toContain('Back to Areas of Expertise');
		expect(EXPERTISE_PAGE_PATH).toBe('/areas-of-expertise');
		expect(EXPERTISE_LAYOUT.detailSectionId).toBe('expertise-detail');
	});
});
