import { describe, expect, test } from 'vitest';
import {
	WHY_CHOOSE_CAPTION,
	WHY_CHOOSE_FEATURES,
	WHY_CHOOSE_HEADING,
	WHY_CHOOSE_LAYOUT,
} from './content';

describe('why-choose content', () => {
	test('exposes Figma heading and two-line caption', () => {
		expect(WHY_CHOOSE_HEADING).toBe('Why Choose Me');
		expect(WHY_CHOOSE_CAPTION.line1).toBe('Trusted medical care focused on accuracy,');
		expect(WHY_CHOOSE_CAPTION.line2).toBe('compassion, and long-term health.');
	});

	test('defines four Figma feature cards', () => {
		expect(WHY_CHOOSE_FEATURES).toHaveLength(4);
		expect(WHY_CHOOSE_FEATURES.map((f) => f.title)).toEqual([
			'Patient-Focused Care',
			'Clinical Accuracy',
			'Clear Guidance',
			'Compassionate Care',
		]);
		for (const feature of WHY_CHOOSE_FEATURES) {
			expect(feature.body.length).toBeGreaterThan(20);
			expect(feature.icon.length).toBeGreaterThan(0);
		}
	});

	test('exposes section landmarks', () => {
		expect(WHY_CHOOSE_LAYOUT.sectionId).toBe('why-choose');
		expect(WHY_CHOOSE_LAYOUT.headingId).toBe('why-choose-heading');
	});
});
