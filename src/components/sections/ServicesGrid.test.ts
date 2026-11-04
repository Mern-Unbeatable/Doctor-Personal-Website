import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { SERVICES_PAGE_CARDS, SERVICES_PAGE_LAYOUT } from '../../lib/services-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ServicesGrid.astro'), 'utf8');

describe('ServicesGrid', () => {
	test('renders Figma feature panel and 3-column grid', () => {
		expect(source).toContain('bg-feature');
		expect(source).toContain('min-[1020px]:grid-cols-3');
		expect(source).toContain('SERVICES_PAGE_CARDS');
		expect(source).toContain('id={SERVICES_PAGE_LAYOUT.gridSectionId}');
		expect(SERVICES_PAGE_LAYOUT.gridSectionId).toBe('services-grid');
		expect(SERVICES_PAGE_CARDS).toHaveLength(6);
	});
});
