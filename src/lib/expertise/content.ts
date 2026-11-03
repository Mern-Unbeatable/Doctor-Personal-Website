/** Figma “Areas of Expertise” section - copy + cards. */

export const EXPERTISE_HEADING = 'Areas of Expertise';

export const EXPERTISE_CTA = {
	label: 'See More',
	href: '#expertise',
} as const;

export const EXPERTISE_CARDS = [
	{
		id: 'hypertension',
		title: 'Hypertension Management',
		href: '#expertise',
		image: {
			src: '/assets/expertise-hypertension.jpg',
			alt: 'Doctor checking a patient’s blood pressure with a digital monitor',
			width: 500,
			height: 636,
		},
	},
	{
		id: 'heart-thyroid',
		title: 'Heart & Thyroid Care',
		href: '#expertise',
		image: {
			src: '/assets/expertise-heart-thyroid.jpg',
			alt: 'Doctor performing a thyroid ultrasound examination',
			width: 500,
			height: 636,
		},
	},
	{
		id: 'respiratory',
		title: 'Respiratory Conditions',
		href: '#expertise',
		image: {
			src: '/assets/expertise-respiratory.jpg',
			alt: 'Doctor listening to a patient’s lungs with a stethoscope',
			width: 500,
			height: 636,
		},
	},
] as const;

export const EXPERTISE_LAYOUT = {
	sectionId: 'expertise',
	headingId: 'expertise-heading',
} as const;
