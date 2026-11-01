import { describe, expect, test } from 'vitest';
import { FAQ_CTA, FAQ_HEADING, FAQ_ITEMS, FAQ_LAYOUT } from './content';

describe('faq content', () => {
	test('exposes Figma heading and CTA', () => {
		expect(FAQ_HEADING).toBe('Any Question?');
		expect(FAQ_CTA.label).toBe('See More');
	});

	test('defines four accordion items', () => {
		expect(FAQ_ITEMS).toHaveLength(4);
		expect(FAQ_ITEMS.map((i) => i.question)).toEqual([
			'How do I book an appointment?',
			'Do I need an appointment before visiting?',
			'Does Dr. Thomas treat chronic conditions?',
			'Are online consultations available?',
		]);
	});

	test('exposes section landmarks', () => {
		expect(FAQ_LAYOUT.sectionId).toBe('faq');
		expect(FAQ_LAYOUT.headingId).toBe('faq-heading');
	});
});
