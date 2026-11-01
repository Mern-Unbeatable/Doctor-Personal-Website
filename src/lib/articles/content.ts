/** Figma “Read Articles” section — copy + cards. */

export const ARTICLES_HEADING = 'Read Articles';

export const ARTICLES_CTA = {
	label: 'Read More',
	href: '#articles',
} as const;

export const ARTICLES_CARD_CTA = 'Read More';

export type Article = {
	id: string;
	title: string;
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
		title: 'Understanding Diabetes: Early Signs and Prevention',
		href: '#articles',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-diabetes.jpg',
			alt: 'Doctor presenting diabetes care guidance on a clinic screen',
			width: 3840,
			height: 2160,
		},
	},
	{
		id: 'blood-pressure',
		title: 'Managing High Blood Pressure: Long-Term Heart Health',
		href: '#articles',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-blood-pressure.jpg',
			alt: 'Doctor discussing blood pressure management with patients',
			width: 1920,
			height: 1280,
		},
	},
] as const;

export const ARTICLES_LAYOUT = {
	sectionId: 'articles',
	headingId: 'articles-heading',
} as const;
