import { describe, expect, test } from 'vitest';
import {
	EXPERTISE_CARDS,
	EXPERTISE_CTA,
	EXPERTISE_HEADING,
	EXPERTISE_LAYOUT,
} from './content';

describe('expertise content', () => {
	test('exposes Figma heading and See More CTA', () => {
		expect(EXPERTISE_HEADING).toBe('Areas of Expertise');
		expect(EXPERTISE_CTA.label).toBe('See More');
	});

	test('defines three expertise cards', () => {
		expect(EXPERTISE_CARDS).toHaveLength(3);
		expect(EXPERTISE_CARDS.map((c) => c.title)).toEqual([
			'Hypertension Management',
			'Heart & Thyroid Care',
			'Respiratory Conditions',
		]);
		for (const card of EXPERTISE_CARDS) {
			expect(card.image.src.startsWith('/assets/expertise-')).toBe(true);
		}
	});

	test('exposes section landmarks', () => {
		expect(EXPERTISE_LAYOUT.sectionId).toBe('expertise');
		expect(EXPERTISE_LAYOUT.headingId).toBe('expertise-heading');
	});
});
