/** Figma “Case Study” section - copy + cards. */

export const CASE_STUDIES_HEADING = 'Case Study';

export const CASE_STUDIES_CTA = {
	label: 'More Case Study',
	href: '#case-studies',
} as const;

export const CASE_STUDIES_CARD_CTA = 'Full Case Study';

export const CASE_STUDIES = [
	{
		id: 'diabetes-management',
		title: 'Comprehensive Diabetes Management',
		href: '#case-studies',
		image: {
			src: '/assets/case-diabetes-management.jpg',
			alt: 'Clinician placing a pulse oximeter on a patient’s finger',
			width: 240,
			height: 210,
		},
	},
	{
		id: 'type2-diabetes',
		title: 'Managing Type 2 Diabetes Effectively',
		href: '#case-studies',
		image: {
			src: '/assets/case-type2-diabetes.jpg',
			alt: 'Doctor preparing a finger-prick glucose check for a patient',
			width: 235,
			height: 210,
		},
	},
] as const;

export const CASE_STUDIES_LAYOUT = {
	sectionId: 'case-studies',
	headingId: 'case-studies-heading',
} as const;
