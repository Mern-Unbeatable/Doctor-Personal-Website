import { describe, expect, test } from 'vitest';
import {
	GET_IN_TOUCH_ABOUT_HEADING,
	GET_IN_TOUCH_FORM,
	GET_IN_TOUCH_HEADING,
	GET_IN_TOUCH_LAYOUT,
} from './content';

describe('get-in-touch content', () => {
	test('exposes Figma heading lines', () => {
		expect(GET_IN_TOUCH_HEADING.line1).toBe('Get in touch with me');
		expect(GET_IN_TOUCH_HEADING.line2).toBe('for Appointment');
	});

	test('exposes about-page accepting-patients copy', () => {
		expect(GET_IN_TOUCH_ABOUT_HEADING.line1).toContain('accepting new patients');
		expect(GET_IN_TOUCH_ABOUT_HEADING.line2).toContain('virtual consultations');
	});

	test('exposes phone field and send CTA', () => {
		expect(GET_IN_TOUCH_FORM.phonePlaceholder).toBe('Phone Number');
		expect(GET_IN_TOUCH_FORM.submitLabel).toBe('Send');
	});

	test('exposes section landmarks', () => {
		expect(GET_IN_TOUCH_LAYOUT.sectionId).toBe('get-in-touch');
		expect(GET_IN_TOUCH_LAYOUT.headingId).toBe('get-in-touch-heading');
	});
});
