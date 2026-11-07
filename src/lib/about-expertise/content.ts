/** About page - Areas of Expertise list + photo (Figma). */

export const ABOUT_EXPERTISE_HEADING = 'Areas of Expertise';

export const ABOUT_EXPERTISE_ITEMS = [
	'Chronic disease management (Diabetes, Hypertension, Heart Disease)',
	'Preventive and primary care',
	'Accurate diagnosis of complex medical conditions',
	'Long-term health monitoring and wellness planning',
	'Patient-centered and compassionate care',
] as const;

export const ABOUT_EXPERTISE_IMAGE = {
	src: '/assets/about-expertise.webp',
	alt: 'Doctor holding a glowing digital sphere of connected healthcare icons',
	width: 860,
	height: 760,
} as const;

export const ABOUT_EXPERTISE_LAYOUT = {
	sectionId: 'about-expertise',
	headingId: 'about-expertise-heading',
} as const;
