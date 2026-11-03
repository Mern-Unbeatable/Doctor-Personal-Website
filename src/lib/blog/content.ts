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

export type BlogSplitSection = {
	heading: string;
	lead: string;
	items: readonly string[];
	closing: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
	/** Insert after this text section index (0 = after first section). */
	afterSectionIndex: number;
	/** Image column side on desktop. */
	imageSide?: 'left' | 'right';
};

/** Full-width heading + lead + list + closing (no image). */
export type BlogListSection = {
	heading: string;
	lead: string;
	items: readonly string[];
	closing: string;
	/** Insert after this text section index (after any splits for that index). */
	afterSectionIndex: number;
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
	splitSections?: readonly BlogSplitSection[];
	listSections?: readonly BlogListSection[];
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
			'Diabetes is a chronic condition that affects how the body regulates blood sugar (glucose). When left undiagnosed or unmanaged, it can lead to serious health complications. Understanding the early warning signs and focusing on prevention are key steps toward long-term health.',
		sections: [
			{
				heading: 'What Is Diabetes?',
				body: 'Diabetes occurs when the body either does not produce enough insulin or cannot effectively use the insulin it produces. Insulin is essential for allowing glucose to enter cells and provide energy. When this process is disrupted, blood sugar levels rise, increasing the risk of long-term damage to vital organs.',
			},
			{
				heading: 'Why Early Detection Matters',
				body: 'Early diagnosis allows for timely treatment, helping to control blood sugar levels and reduce the risk of complications such as heart disease, kidney damage, nerve problems, and vision loss. Routine checkups and screenings play a crucial role in early detection.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'Diabetes is a manageable condition when detected early and treated properly. By staying informed, adopting healthy habits, and scheduling regular medical checkups, individuals can take control of their health and reduce the risk of serious complications.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Common Early Signs of Diabetes',
				lead: 'Common early signs include:',
				items: [
					'Frequent urination',
					'Increased thirst and hunger',
					'Unexplained weight loss',
					'Persistent fatigue',
					'Blurred vision',
					'Slow-healing wounds or frequent infections',
				],
				closing:
					'If these symptoms persist, it is important to seek medical evaluation promptly.',
				image: {
					src: '/assets/article-diabetes-glucose.jpg',
					alt: 'Hands holding a blue glucose meter showing high blood sugar',
					width: 1280,
					height: 720,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'Risk Factors for Diabetes',
				lead: 'Several factors can increase the risk:',
				items: [
					'Family history of diabetes',
					'Overweight or obesity',
					'Sedentary lifestyle',
					'Poor dietary habits',
					'High blood pressure or cholesterol',
					'Increasing age',
				],
				closing:
					'Understanding these risks can help individuals take proactive steps toward prevention.',
				image: {
					src: '/assets/article-diabetes-risk.jpg',
					alt: 'Arm with blood pressure cuff beside a monitor and a notepad labeled Diabetes',
					width: 1280,
					height: 720,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Preventing Diabetes Through Lifestyle Choices',
				lead: 'While some risk factors cannot be changed, many preventive measures are within your control:',
				items: [
					'Maintain a balanced, nutritious diet',
					'Engage in regular physical activity',
					'Maintain a healthy weight',
					'Monitor blood sugar levels if advised by a doctor',
					'Manage stress and get adequate sleep',
				],
				closing:
					'Small, consistent lifestyle changes can significantly lower the risk of developing diabetes.',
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
