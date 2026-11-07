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
