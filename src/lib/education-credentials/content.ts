/** Figma “Education & Credentials” - about page section. */

export const EDUCATION_CREDENTIALS_HEADING = 'Education & Credentials';

export const EDUCATION_CREDENTIALS_INTRO =
	'Dr. Thomas completed his medical degree and specialist training in Internal Medicine, and keeps his knowledge current through ongoing education so every patient benefits from modern, evidence-based practice.';

export const EDUCATION_CREDENTIALS_ITEMS = [
	'Doctor of Medicine (MD)',
	'Residency in Internal Medicine',
	'Board Certified in Internal Medicine',
	'Adult primary & chronic care',
	'Continuing medical education in diabetes and hypertension care',
	'Member of national and regional medical associations',
] as const;

export const EDUCATION_CREDENTIALS_IMAGE = {
	src: '/assets/education-certified.webp',
	alt: 'Dr. Thomas smiling in a graduation cap and gown with an MD stole, holding a diploma and a pencil, a stethoscope around his neck',
	width: 1200,
	height: 1200,
} as const;

export const EDUCATION_CREDENTIALS_LAYOUT = {
	sectionId: 'education-credentials',
	headingId: 'education-credentials-heading',
} as const;
