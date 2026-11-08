/** Figma “Education & Credentials” - about page section. */

export const EDUCATION_CREDENTIALS_HEADING = 'Education & Credentials';

export const EDUCATION_CREDENTIALS_ITEMS = [
	'Doctor of Medicine (MD)',
	'Residency in Internal Medicine',
	'Board Certified in Internal Medicine',
	'Adult primary & chronic care',
] as const;

export const EDUCATION_CREDENTIALS_IMAGE = {
	src: '/assets/education-certified.webp',
	alt: 'Dr. Kamrul smiling in a graduation cap and gown with an MD stole, holding a diploma and a pencil, a stethoscope around his neck',
	width: 1200,
	height: 1200,
} as const;

export const EDUCATION_CREDENTIALS_LAYOUT = {
	sectionId: 'education-credentials',
	headingId: 'education-credentials-heading',
} as const;
