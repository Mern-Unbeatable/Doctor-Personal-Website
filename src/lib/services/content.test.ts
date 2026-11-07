import { describe, expect, test } from 'vitest';
import {
	SERVICES_CARDS,
	SERVICES_DESCRIPTION,
	SERVICES_HEADING,
	SERVICES_LAYOUT,
} from './content';

describe('services content', () => {
	test('exposes Figma heading and description', () => {
		expect(SERVICES_HEADING.line1).toBe('My');
		expect(SERVICES_HEADING.line2).toBe('Services');
		expect(SERVICES_DESCRIPTION).toContain('Personalized medical services');
	});

	test('defines carousel service cards', () => {
		expect(SERVICES_CARDS.length).toBeGreaterThanOrEqual(5);
		expect(SERVICES_CARDS[0].title).toBe('General Medicine Consultation');
		expect(SERVICES_CARDS[1].title).toBe('Chronic Disease Management');
		expect(SERVICES_CARDS[2].title).toBe('Preventive Health Checkups');
		SERVICES_CARDS.forEach((card, index) => {
			expect(card.image.src).toBe(`/assets/services${index + 1}.webp`);
			expect(card.href).toMatch(/^\/(services|areas-of-expertise)\//);
		});
		expect(SERVICES_CARDS[0].href).toBe('/services/general-medicine-consultation');
		expect(SERVICES_CARDS[3].href).toBe('/areas-of-expertise/hypertension-management');
	});

	test('exposes section landmarks', () => {
		expect(SERVICES_LAYOUT.sectionId).toBe('services');
		expect(SERVICES_LAYOUT.headingId).toBe('services-heading');
	});
});
