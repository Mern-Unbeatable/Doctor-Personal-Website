/** Figma About section copy and media — single source for UI + tests. */

export const ABOUT_HEADING = 'About';

/** Three-line Figma body; line 1 carries Internal Medicine emphasis. */
export const ABOUT_DESCRIPTION = {
	line1Prefix: 'Dr. Thomas is an ',
	emphasis: 'Internal Medicine',
	line2: 'specialist skilled in diagnosing, treating,',
	line3: 'and preventing chronic diseases.',
} as const;

export const ABOUT_IMAGE = {
	src: '/assets/about.jpg',
	alt: 'Dr. Thomas smiling while checking a patient with a portable monitor in a hospital room',
	width: 1080,
	height: 840,
} as const;

export const ABOUT_CTA = {
	label: 'More About Me',
	href: '#contact',
} as const;

/** Landmark ids + documented Figma layout tokens (classes stay literal in the view for Tailwind). */
export const ABOUT_LAYOUT = {
	sectionId: 'about',
	headingId: 'about-heading',
	minLaptop: 'min-[1020px]',
	imageRadiusClass: 'rounded-[2.5rem]',
} as const;
