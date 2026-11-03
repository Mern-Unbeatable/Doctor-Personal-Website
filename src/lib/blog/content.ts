/** Blog page — Figma title + 2×2 article grid + Show More. */

export const BLOG_PAGE_TITLE = 'Blog';

export const BLOG_SHOW_MORE = {
	label: 'Show More',
	href: '#blog-grid',
} as const;

export const BLOG_CARD_CTA = 'Read More';

export type BlogPost = {
	id: string;
	titleLead: string;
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

export const BLOG_POSTS: readonly BlogPost[] = [
	{
		id: 'diabetes-prevention',
		titleLead: 'Understanding Diabetes:',
		titleRest: 'Early Signs and Prevention',
		href: '#blog-grid',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-diabetes.jpg',
			alt: 'Doctor presenting diabetes care guidance on a clinic screen',
			width: 960,
			height: 720,
		},
	},
	{
		id: 'blood-pressure',
		titleLead: 'Managing High Blood Pressure:',
		titleRest: 'Long-Term Heart Health',
		href: '#blog-grid',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-blood-pressure.jpg',
			alt: 'Doctor discussing blood pressure management with patients',
			width: 960,
			height: 720,
		},
	},
	{
		id: 'chronic-disease',
		titleLead: 'Understanding Chronic',
		titleRest: 'Disease Management',
		href: '#blog-grid',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/contact.jpg',
			alt: 'Doctor consulting with a patient using charts in a clinic',
			width: 960,
			height: 720,
		},
	},
	{
		id: 'preventive-care',
		titleLead: 'The Importance of Preventive',
		titleRest: 'Care for Adults',
		href: '#blog-grid',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/service-preventive-care.jpg',
			alt: 'Doctor reviewing preventive care data with a patient on a tablet',
			width: 960,
			height: 720,
		},
	},
] as const;

export const BLOG_LAYOUT = {
	heroSectionId: 'blog-hero',
	heroHeadingId: 'blog-page-heading',
	gridSectionId: 'blog-grid',
} as const;
