import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	SERVICES_DETAIL_INCLUDES_HEADING,
	SERVICES_PAGE_CARDS,
	SERVICES_PAGE_LAYOUT,
} from '../../lib/services-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ServiceDetail.astro'), 'utf8');

describe('ServiceDetail', () => {
	test('matches Figma detail composition', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(source).toContain('service.title');
		expect(source).toContain('service.paragraphs');
		expect(source).toContain('service.includes');
		expect(source).toContain('service.audience');
		expect(source).toContain('service.approach');
		expect(source).toContain('service.whyChoose');
		expect(source).toContain('icon-shopping-bag.webp');
		expect(source).toContain('pt-[clamp(9rem,15vw,11rem)]');
		expect(source).toContain('pb-[clamp(7.5rem,15vw,12rem)]');
		expect(source).toContain('aspect-[2.05/1]');
		expect(source).toContain('id={SERVICES_PAGE_LAYOUT.detailSectionId}');
		expect(SERVICES_PAGE_LAYOUT.detailSectionId).toBe('service-detail');
		expect(SERVICES_DETAIL_INCLUDES_HEADING).toBe('What This Service Includes');
		expect(SERVICES_PAGE_CARDS[0].slug).toBe('general-medicine-consultation');
		expect(SERVICES_PAGE_CARDS[0].whyChoose.heading).toBe(
			'Why Choose General Medicine Consultation',
		);
	});
});

