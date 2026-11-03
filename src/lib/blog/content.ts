/** Blog listing + detail pages — Figma content. */

export const BLOG_PAGE_TITLE = 'Blog';

export const BLOG_SHOW_MORE = {
	label: 'Show More',
	href: '#blog-grid',
} as const;

export const BLOG_CARD_CTA = 'Read More';

export type BlogSection = {
	heading: string;
	body: string;
};

export type BlogPost = {
	id: string;
	slug: string;
	titleLead: string;
	titleRest: string;
	/** Full title for detail page H1 */
	title: string;
	href: string;
	meta: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
	intro: string;
	sections: readonly BlogSection[];
};

export const BLOG_POSTS: readonly BlogPost[] = [
	{
		id: 'diabetes-prevention',
		slug: 'understanding-diabetes-early-signs-and-prevention',
		titleLead: 'Understanding Diabetes:',
		titleRest: 'Early Signs and Prevention',
		title: 'Understanding Diabetes: Early Signs and Prevention.',
		href: '/blog/understanding-diabetes-early-signs-and-prevention',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-diabetes.jpg',
			alt: 'Doctor presenting diabetes care guidance on a clinic screen',
			width: 1440,
			height: 720,
		},
		intro:
			'Diabetes is one of the most common chronic conditions affecting adults worldwide. Early awareness and lifestyle changes can significantly reduce the risk of long-term complications.',
		sections: [
			{
				heading: 'What Is Diabetes?',
				body: 'Diabetes occurs when the body cannot properly regulate blood sugar levels due to insufficient insulin production or insulin resistance. Over time, elevated blood sugar can damage the heart, kidneys, nerves, and eyes.',
			},
		],
	},
	{
		id: 'blood-pressure',
		slug: 'managing-high-blood-pressure-long-term-heart-health',
		titleLead: 'Managing High Blood Pressure:',
		titleRest: 'Long-Term Heart Health',
		title: 'Managing High Blood Pressure: Long-Term Heart Health.',
		href: '/blog/managing-high-blood-pressure-long-term-heart-health',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/article-blood-pressure.jpg',
			alt: 'Doctor discussing blood pressure management with patients',
			width: 1440,
			height: 720,
		},
		intro:
			'High blood pressure often develops quietly, yet it remains one of the strongest risk factors for heart disease and stroke. Consistent monitoring and simple daily habits can protect long-term heart health.',
		sections: [
			{
				heading: 'Why Blood Pressure Matters',
				body: 'When blood pressure stays elevated, arteries harden and the heart works harder than it should. Over years, this increases the chance of heart attack, kidney disease, and vision problems — even without obvious symptoms.',
			},
		],
	},
	{
		id: 'chronic-disease',
		slug: 'understanding-chronic-disease-management',
		titleLead: 'Understanding Chronic',
		titleRest: 'Disease Management',
		title: 'Understanding Chronic Disease Management.',
		href: '/blog/understanding-chronic-disease-management',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/contact.jpg',
			alt: 'Doctor consulting with a patient using charts in a clinic',
			width: 1440,
			height: 720,
		},
		intro:
			'Chronic conditions such as diabetes, hypertension, and heart disease require ongoing care — not one-time treatment. A structured management plan helps patients stay stable and improve quality of life.',
		sections: [
			{
				heading: 'A Long-Term Care Approach',
				body: 'Effective chronic disease management combines regular check-ups, medication review, lifestyle guidance, and clear communication. Patients who understand their condition are better equipped to prevent complications.',
			},
		],
	},
	{
		id: 'preventive-care',
		slug: 'the-importance-of-preventive-care-for-adults',
		titleLead: 'The Importance of Preventive',
		titleRest: 'Care for Adults',
		title: 'The Importance of Preventive Care for Adults.',
		href: '/blog/the-importance-of-preventive-care-for-adults',
		meta: 'January 27, 2025 | 4 min read',
		image: {
			src: '/assets/service-preventive-care.jpg',
			alt: 'Doctor reviewing preventive care data with a patient on a tablet',
			width: 1440,
			height: 720,
		},
		intro:
			'Preventive care helps detect health issues early — often before symptoms appear. For adults, routine screenings and lifestyle counseling are among the most effective ways to protect long-term wellness.',
		sections: [
			{
				heading: 'Prevention Before Treatment',
				body: 'Annual exams, blood work, blood pressure checks, and personalized risk assessment allow doctors to intervene early. Small preventive steps today can reduce the need for complex treatment later.',
			},
		],
	},
] as const;

export const BLOG_LAYOUT = {
	heroSectionId: 'blog-hero',
	heroHeadingId: 'blog-page-heading',
	gridSectionId: 'blog-grid',
	detailSectionId: 'blog-detail',
} as const;

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
	return BLOG_POSTS.find((post) => post.slug === slug);
}
