import { describe, expect, test } from 'vitest';
import {
	BOOK_APPOINTMENT_IMAGE,
	BOOK_APPOINTMENT_LAYOUT,
	BOOK_APPOINTMENT_PAGE_PATH,
	BOOK_APPOINTMENT_SCHEDULE,
	BOOK_APPOINTMENT_FORM_HEADING,
	BOOK_APPOINTMENT_TITLE,
} from './content';

describe('book appointment content', () => {
	test('exposes Schedule a check-up page path and title', () => {
		expect(BOOK_APPOINTMENT_PAGE_PATH).toBe('/book-appointment');
		expect(BOOK_APPOINTMENT_TITLE).toBe('Schedule a check-up');
		expect(BOOK_APPOINTMENT_FORM_HEADING).toBe('Book Appointment');
		expect(BOOK_APPOINTMENT_LAYOUT.sectionId).toBe('book-appointment');
	});

	test('defines Figma timing table', () => {
		expect(BOOK_APPOINTMENT_SCHEDULE.headers).toEqual(['Week', 'Place', 'Timing']);
		expect(BOOK_APPOINTMENT_SCHEDULE.rows).toEqual([
			{ week: 'Monday-Friday', place: 'Popular Clinic', timing: '11AM-7PM' },
			{ week: 'Sunday', place: 'Close', timing: '11AM-2PM' },
		]);
	});

	test('uses the clinic visit photo', () => {
		expect(BOOK_APPOINTMENT_IMAGE.src).toBe('/assets/contact.webp');
		expect(BOOK_APPOINTMENT_IMAGE.width).toBe(2400);
		expect(BOOK_APPOINTMENT_IMAGE.height).toBe(1792);
	});
});
