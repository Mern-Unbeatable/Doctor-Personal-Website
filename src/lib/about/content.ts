/** Figma About section copy and media - single source for UI + tests. */

export const ABOUT_HEADING = 'About';

/** Three-line Figma body; line 1 carries Internal Medicine emphasis. */
export const ABOUT_DESCRIPTION = {
	line1Prefix: 'Dr. Kamrul is an ',
	emphasis: 'Internal Medicine',
	line2: 'specialist skilled in diagnosing, treating,',
	line3: 'and preventing chronic diseases.',
} as const;

export const ABOUT_IMAGE = {
	src: '/assets/about.webp',
	alt: 'Dr. Kamrul smiling while checking a patient with a portable monitor in a hospital room',
	width: 1080,
	height: 840,
} as const;

export const ABOUT_CTA = {
	label: 'More About Me',
	href: '/about',
} as const;

/** Landmark ids + documented Figma layout tokens (classes stay literal in the view for Tailwind). */
export const ABOUT_LAYOUT = {
	sectionId: 'about',
	headingId: 'about-heading',
	imageRadiusClass: 'rounded-[2.5rem]',
} as const;

/** About page hero - Figma page header strip (title + photo + intro). */

export const ABOUT_PAGE_TITLE = 'About';

/** Exact Figma intro under the hero photo (brand name uses site doctor). */
export const ABOUT_PAGE_INTRO =
	'Dr. Kamrul is a highly experienced Internal Medicine specialist dedicated to diagnosing, treating, and preventing a wide range of chronic and complex medical conditions. He focuses on delivering personalized, evidence-based care while building long-term, trusted relationships with his patients.';

export const ABOUT_PAGE_IMAGE = {
	src: '/assets/about.webp',
	alt: 'Dr. Kamrul smiling while speaking with a patient in a hospital room',
	width: 1440,
	height: 720,
} as const;

export const ABOUT_PAGE_LAYOUT = {
	sectionId: 'about-hero',
	headingId: 'about-page-heading',
} as const;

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
