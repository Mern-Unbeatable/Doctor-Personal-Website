/** Figma “Read Articles” section. The cards are the newest posts from the blog. */

export const ARTICLES_HEADING = 'Read Articles';

export const ARTICLES_CTA = {
	label: 'Read More',
	href: '/blog',
} as const;

export const ARTICLES_CARD_CTA = 'Read More';

/** The home page shows the newest blog posts; this is how many. */
export const ARTICLES_COUNT = 2;

export const ARTICLES_LAYOUT = {
	sectionId: 'articles',
	headingId: 'articles-heading',
	/** Figma home card photo: 326 x 307 frame (width / height). */
	cardImageAspect: '326 / 307',
} as const;
