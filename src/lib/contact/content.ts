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
	lines: ['Dhaka, Bangladesh'] as const,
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

/** The services of the Services page. The booking form lists the saved ones; this is what it shows before any are saved. */
export const CONTACT_SERVICE_OPTIONS = [
	'General Medicine Consultation',
	'Chronic Disease Management',
	'Preventive Healthcare',
	'Lifestyle & Wellness Guidance',
	'Diabetes Screening & Management',
	'Preventive Health Checkups',
] as const;

export const CONTACT_FORM = {
	namePlaceholder: 'Name',
	emailPlaceholder: 'Email',
	phonePlaceholder: 'Phone Number',
	countryLabel: 'Country code',
	datePlaceholder: 'Choose Date',
	timePlaceholder: 'Choose a time',
	timeWaiting: 'Choose a chamber and a date first',
	timeEmpty: 'No free time on this day.',
	timeRequired: 'Please choose a time.',
	servicePlaceholder: 'Choose Services',
	messagePlaceholder: 'Message',
	submitLabel: 'Book Appointment',
	sendingLabel: 'Sending...',
	savedNotice: 'Thank you! Your request has been received. The clinic will contact you to confirm your appointment.',
	sentNotice: 'Your email app should open with the request ready to send. If it does not, email us directly.',
} as const;

export const CONTACT_LAYOUT = {
	sectionId: 'contact',
	headingId: 'contact-heading',
} as const;

/** Contact page - Figma “Contact Me” hero + info cards. */

export const CONTACT_PAGE_TITLE = 'Contact Me';

export type ContactPageCard = {
	id: 'phone' | 'email' | 'location';
	label: string;
	value: string;
	href?: string;
	icon: 'phone' | 'email' | 'location';
};

export const CONTACT_PAGE_CARDS: readonly ContactPageCard[] = [
	{
		id: 'phone',
		label: "Reach out - I'm here to help",
		value: '+6232 1151 2211',
		href: 'tel:+623211512211',
		icon: 'phone',
	},
	{
		id: 'email',
		label: 'Feel free to reach out by email',
		value: 'hello@drkamrul.com',
		href: 'mailto:hello@drkamrul.com',
		icon: 'email',
	},
	{
		id: 'location',
		label: 'Where did you find me?',
		value: 'Dhaka, Bangladesh',
		icon: 'location',
	},
] as const;

export const CONTACT_PAGE_LAYOUT = {
	heroSectionId: 'contact-hero',
	heroHeadingId: 'contact-page-heading',
	cardsSectionId: 'contact-cards',
} as const;
