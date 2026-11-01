/** Figma “My Services” carousel — copy + cards. */

export const SERVICES_HEADING = 'My Services';

export const SERVICES_DESCRIPTION =
	'Personalized medical services designed to support your health at every stage of life.';

export const SERVICES_CARDS = [
	{
		id: 'general-medicine',
		title: 'General Medicine Consultation',
		href: '#services',
		image: {
			src: '/assets/service-general-medicine.jpg',
			alt: 'Doctor reviewing patient notes at a desk with a laptop',
			width: 420,
			height: 500,
		},
	},
	{
		id: 'chronic-disease',
		title: 'Chronic Disease Management',
		href: '#services',
		image: {
			src: '/assets/service-chronic-disease.jpg',
			alt: 'Clinician using a stethoscope during a patient examination',
			width: 420,
			height: 500,
		},
	},
	{
		id: 'preventive-care',
		title: 'Preventive Health Checkups',
		href: '#services',
		image: {
			src: '/assets/service-preventive-care.jpg',
			alt: 'Doctor providing preventive care consultation',
			width: 900,
			height: 900,
		},
	},
] as const;

export const SERVICES_LAYOUT = {
	sectionId: 'services',
	headingId: 'services-heading',
} as const;
