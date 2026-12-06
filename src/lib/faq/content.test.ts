import { describe, expect, test } from 'vitest';
import {
	FAQ_CTA,
	FAQ_EMPTY,
	FAQ_HEADING,
	FAQ_LAYOUT,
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

	test('has no built-in questions (they come from the backend) and a sentence for when they cannot be shown', () => {
		expect(FAQ_EMPTY.length).toBeGreaterThan(10);
	});

	test('exposes section landmarks', () => {
		expect(FAQ_LAYOUT.sectionId).toBe('faq');
		expect(FAQ_LAYOUT.headingId).toBe('faq-heading');
		expect(FAQ_LAYOUT.pageSectionId).toBe('faq-page');
		expect(FAQ_LAYOUT.pageHeadingId).toBe('faq-page-heading');
	});
});
