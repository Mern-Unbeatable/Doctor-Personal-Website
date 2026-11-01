import { describe, expect, test } from 'vitest';
import {
	SERVICES_CARDS,
	SERVICES_DESCRIPTION,
	SERVICES_HEADING,
	SERVICES_LAYOUT,
} from './content';

describe('services content', () => {
	test('exposes Figma heading and description', () => {
		expect(SERVICES_HEADING).toBe('My Services');
		expect(SERVICES_DESCRIPTION).toContain('Personalized medical services');
	});

	test('defines carousel service cards', () => {
		expect(SERVICES_CARDS.length).toBeGreaterThanOrEqual(2);
		expect(SERVICES_CARDS[0].title).toBe('General Medicine Consultation');
		expect(SERVICES_CARDS[1].title).toBe('Chronic Disease Management');
		for (const card of SERVICES_CARDS) {
			expect(card.image.src.startsWith('/assets/service-')).toBe(true);
		}
	});

	test('exposes section landmarks', () => {
		expect(SERVICES_LAYOUT.sectionId).toBe('services');
		expect(SERVICES_LAYOUT.headingId).toBe('services-heading');
	});
});
