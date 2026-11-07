/** Figma “Contact Info” - form + clinic details. */

export const CONTACT_HEADING = 'Contact Info';

export const CONTACT_SUBTITLE = "Questions? Comments? We're just a message away";

export const CONTACT_IMAGE = {
	src: '/assets/contact.webp',
	alt: 'Doctor reviewing documents with a patient in the clinic',
	width: 460,
	height: 340,
} as const;

export const CONTACT_HOURS = {
	title: 'Work Hours',
	entries: [
		{ days: 'Monday-Friday', hours: '11AM-7PM' },
		{ days: 'Sunday', hours: '11AM-2PM' },
	] as const,
} as const;

export const CONTACT_LOCATION = {
	title: 'Location',
	lines: ['California, US'] as const,
} as const;

export const CONTACT_SUPPORT = {
	title: 'Support',
	email: { label: 'Email:', value: 'hello@drkamrul.com', href: 'mailto:hello@drkamrul.com' },
	phone: { label: 'Phone:', value: '+6232 1151 2211', href: 'tel:+623211512211' },
} as const;

export const CONTACT_SOCIALS = [
	{ id: 'x', label: 'X', href: 'https://x.com' },
	{ id: 'facebook', label: 'Facebook', href: 'https://facebook.com' },
	{ id: 'instagram', label: 'Instagram', href: 'https://instagram.com' },
	{ id: 'youtube', label: 'YouTube', href: 'https://youtube.com' },
] as const;

export type ContactSocialId = (typeof CONTACT_SOCIALS)[number]['id'];

export const CONTACT_SERVICE_OPTIONS = [
	'General Medicine Consultation',
	'Chronic Disease Management',
	'Preventive Health Checkups',
	'Hypertension Care Plans',
	'Heart & Thyroid Screening',
	'Respiratory Care Support',
] as const;

export const CONTACT_FORM = {
	namePlaceholder: 'Name',
	emailPlaceholder: 'Email',
	datePlaceholder: 'Choose Date',
	servicePlaceholder: 'Choose Services',
	messagePlaceholder: 'Message',
	submitLabel: 'Book Appointment',
} as const;

export const CONTACT_LAYOUT = {
	sectionId: 'contact',
	headingId: 'contact-heading',
} as const;
