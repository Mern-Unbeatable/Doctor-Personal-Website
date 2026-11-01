import { describe, expect, test } from 'vitest';
import {
	CONTACT_FORM,
	CONTACT_HEADING,
	CONTACT_HOURS,
	CONTACT_LAYOUT,
	CONTACT_SERVICE_OPTIONS,
	CONTACT_SOCIALS,
	CONTACT_SUBTITLE,
} from './content';

describe('contact content', () => {
	test('exposes Figma heading and subtitle', () => {
		expect(CONTACT_HEADING).toBe('Contact Info');
		expect(CONTACT_SUBTITLE).toContain('message away');
	});

	test('defines clinic details, services, and socials', () => {
		expect(CONTACT_HOURS.entries).toEqual([
			{ days: 'Monday-Friday', hours: '11AM-7PM' },
			{ days: 'Sunday', hours: '11AM-2PM' },
		]);
		expect(CONTACT_SERVICE_OPTIONS.length).toBeGreaterThan(3);
		expect(CONTACT_SOCIALS.map((s) => s.id)).toEqual(['x', 'facebook', 'instagram', 'youtube']);
		expect(CONTACT_FORM.submitLabel).toBe('Book Appointment');
	});

	test('exposes section landmarks', () => {
		expect(CONTACT_LAYOUT.sectionId).toBe('contact');
		expect(CONTACT_LAYOUT.headingId).toBe('contact-heading');
	});
});
