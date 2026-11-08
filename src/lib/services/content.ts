/** Figma “My Services” carousel - copy + cards. */

export const SERVICES_HEADING = {
	line1: 'My',
	line2: 'Services',
} as const;

export const SERVICES_DESCRIPTION =
	'Personalized medical services designed to support your health at every stage of life.';

export const SERVICES_CARDS = [
	{
		id: 'general-medicine',
		title: 'General Medicine Consultation',
		href: '/services/general-medicine-consultation',
		image: {
			src: '/assets/services1.webp',
			alt: 'Doctor reviewing patient notes at a desk with a laptop',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'chronic-disease',
		title: 'Chronic Disease Management',
		href: '/services/chronic-disease-management',
		image: {
			src: '/assets/services2.webp',
			alt: 'Clinician using a stethoscope during a patient examination',
			width: 3072,
			height: 1728,
		},
	},
	{
		id: 'preventive-care',
		title: 'Preventive Health Checkups',
		href: '/services/preventive-health-checkups',
		image: {
			src: '/assets/services3.webp',
			alt: 'Doctor providing preventive care consultation',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'hypertension-care',
		title: 'Hypertension Care Plans',
		href: '/areas-of-expertise/hypertension-management',
		image: {
			src: '/assets/services4.webp',
			alt: 'Doctor checking blood pressure during a clinic visit',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'heart-thyroid',
		title: 'Heart & Thyroid Screening',
		href: '/areas-of-expertise/heart-thyroid-care',
		image: {
			src: '/assets/services5.webp',
			alt: 'Doctor performing a thyroid ultrasound examination',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'respiratory-care',
		title: 'Respiratory Care Support',
		href: '/areas-of-expertise/respiratory-conditions',
		image: {
			src: '/assets/services6.webp',
			alt: 'Doctor listening to a patient’s lungs with a stethoscope',
			width: 3840,
			height: 2160,
		},
	},
] as const;

export const SERVICES_LAYOUT = {
	sectionId: 'services',
	headingId: 'services-heading',
	/** Figma carousel card photo: 383 x 347 frame (width / height). */
	cardImageAspect: '383 / 347',
} as const;
