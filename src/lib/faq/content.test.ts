import { describe, expect, test } from 'vitest';
import {
	FAQ_CTA,
	FAQ_HEADING,
	FAQ_ITEMS,
	FAQ_LAYOUT,
	FAQ_PAGE_ITEMS,
	FAQ_PAGE_PATH,
	FAQ_PAGE_TITLE,
} from './content';

describe('faq content', () => {
	test('exposes Figma heading and CTA', () => {
		expect(FAQ_HEADING).toBe('Any Question?');
		expect(FAQ_CTA.label).toBe('See More');
		expect(FAQ_CTA.href).toBe(FAQ_PAGE_PATH);
		expect(FAQ_PAGE_PATH).toBe('/faq');
		expect(FAQ_PAGE_TITLE).toBe("Have Questions? We're Here to Help");
	});

	test('defines four strip items and ten page items', () => {
		expect(FAQ_ITEMS).toHaveLength(4);
		expect(FAQ_PAGE_ITEMS).toHaveLength(10);
		expect(FAQ_ITEMS.map((i) => i.question)).toEqual([
			'How do I book an appointment?',
			'Do I need an appointment before visiting?',
			'Does Dr. Thomas treat chronic conditions?',
			'Are online consultations available?',
		]);
		expect(FAQ_PAGE_ITEMS.slice(0, 4)).toEqual(FAQ_ITEMS);
		expect(FAQ_PAGE_ITEMS[9]?.question).toBe('Do you offer follow-up consultations?');
	});

	test('exposes section landmarks', () => {
		expect(FAQ_LAYOUT.sectionId).toBe('faq');
		expect(FAQ_LAYOUT.headingId).toBe('faq-heading');
		expect(FAQ_LAYOUT.pageSectionId).toBe('faq-page');
		expect(FAQ_LAYOUT.pageHeadingId).toBe('faq-page-heading');
	});
});
