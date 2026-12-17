/** Figma “Schedule a check-up” - Book Appointment page. */

export const BOOK_APPOINTMENT_PAGE_PATH = '/book-appointment';

export const BOOK_APPOINTMENT_TITLE = 'Schedule a check-up';

/** The heading on the booking form. */
export const BOOK_APPOINTMENT_FORM_HEADING = 'Book Appointment';

export const BOOK_APPOINTMENT_IMAGE = {
	src: '/assets/contact.webp',
	alt: 'Doctor handing papers to a patient during a clinic visit',
	width: 2400,
	height: 1792,
} as const;

export const BOOK_APPOINTMENT_SCHEDULE = {
	heading: 'Timing for Appointments',
	headers: ['Week', 'Place', 'Timing'] as const,
	rows: [
		{ week: 'Monday-Friday', place: 'Popular Clinic', timing: '11AM-7PM' },
		{ week: 'Sunday', place: 'Close', timing: '11AM-2PM' },
	] as const,
} as const;

export const BOOK_APPOINTMENT_LAYOUT = {
	sectionId: 'book-appointment',
	headingId: 'book-appointment-heading',
	formId: 'book-appointment-form',
	scheduleHeadingId: 'book-appointment-schedule-heading',
} as const;
