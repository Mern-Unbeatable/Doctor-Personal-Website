/** Figma “Read Articles” section - copy + cards. */

export const ARTICLES_HEADING = 'Read Articles';

export const ARTICLES_CTA = {
	label: 'Read More',
	href: '/blog',
} as const;

export const ARTICLES_CARD_CTA = 'Read More';

export type Article = {
	id: string;
	/** Bold lead, e.g. "Understanding Diabetes:" */
	titleLead: string;
	/** Normal-weight rest, e.g. "Early Signs and Prevention" */
	titleRest: string;
	href: string;
	meta: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
};

export const ARTICLES: readonly Article[] = [
	{
		id: 'diabetes-prevention',
		titleLead: 'Understanding Diabetes:',
		titleRest: 'Early Signs and Prevention',
		href: '/blog/understanding-diabetes-early-signs-and-prevention',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-diabetes.webp',
			alt: 'Doctor presenting diabetes care guidance on a clinic screen',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'blood-pressure',
		titleLead: 'Managing High Blood Pressure:',
		titleRest: 'Long-Term Heart Health',
		href: '/blog/managing-high-blood-pressure-long-term-heart-health',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-blood-pressure.webp',
			alt: 'Doctor discussing blood pressure management with patients',
			width: 1920,
			height: 1280,
		},
	},
] as const;

export const ARTICLES_LAYOUT = {
	sectionId: 'articles',
	headingId: 'articles-heading',
	/** Figma home card photo: 326 x 307 frame (width / height). */
	cardImageAspect: '326 / 307',
} as const;
