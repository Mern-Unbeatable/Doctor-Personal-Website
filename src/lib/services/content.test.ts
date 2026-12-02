import { describe, expect, test } from 'vitest';
import {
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

	test('exposes section landmarks', () => {
		expect(SERVICES_LAYOUT.sectionId).toBe('services');
		expect(SERVICES_LAYOUT.headingId).toBe('services-heading');
	});
});
