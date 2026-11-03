/** Figma “Get in touch” appointment strip. */

export const GET_IN_TOUCH_HEADING = {
	line1: 'Get in touch with me',
	line2: 'for Appointment',
} as const;

/** About page Get in Touch copy (home keeps GET_IN_TOUCH_HEADING). */
export const GET_IN_TOUCH_ABOUT_HEADING = {
	line1: 'Dr. Kamrul is currently accepting new patients.',
	line2: 'Appointments are available for in-person and virtual consultations, ensuring flexible and accessible care.',
} as const;

export const GET_IN_TOUCH_FORM = {
	phoneLabel: 'Phone Number',
	phoneName: 'phone',
	phonePlaceholder: 'Phone Number',
	submitLabel: 'Send',
} as const;

export const GET_IN_TOUCH_LAYOUT = {
	sectionId: 'get-in-touch',
	headingId: 'get-in-touch-heading',
} as const;
