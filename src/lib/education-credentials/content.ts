/** Figma “Education & Credentials” - about page section. */

export const EDUCATION_CREDENTIALS_HEADING = 'Education & Credentials';

export const EDUCATION_CREDENTIALS_ITEMS = [
	'Doctor of Medicine (MD)',
	'Residency in Internal Medicine',
	'Board Certified in Internal Medicine',
	'Adult primary & chronic care',
] as const;

export const EDUCATION_CREDENTIALS_IMAGE = {
	src: '/assets/education-credentials.webp',
	alt: 'Dr. Kamrul in graduation attire holding a diploma with an MD stole and stethoscope',
	width: 900,
	height: 900,
} as const;

export const EDUCATION_CREDENTIALS_LAYOUT = {
	sectionId: 'education-credentials',
	headingId: 'education-credentials-heading',
} as const;
