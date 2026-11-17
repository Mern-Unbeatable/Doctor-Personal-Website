/** Blog listing + detail pages. Figma content. */

export const BLOG_PAGE_TITLE = 'Blog';

export const BLOG_SHOW_MORE = 'Show More';

/** How many posts the grid shows before "Show More" reveals the rest. */
export const BLOG_INITIAL_COUNT = 4;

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
	/** The date, for example "January 27, 2025". Posts saved earlier may still end with " | 4 min read"; it is not shown. */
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
		meta: 'January 27, 2025',
		image: {
			src: '/assets/article-diabetes.webp',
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
					src: '/assets/article-diabetes-glucose.webp',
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
					src: '/assets/article-diabetes-risk.webp',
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
		meta: 'January 27, 2025',
		image: {
			src: '/assets/article-blood-pressure.webp',
			alt: 'Doctor discussing blood pressure management with patients',
			width: 1440,
			height: 720,
		},
		intro:
			'High blood pressure often develops quietly, yet it remains one of the strongest risk factors for heart disease and stroke. Consistent monitoring and simple daily habits can protect long-term heart health and help you stay in control of your numbers.',
		sections: [
			{
				heading: 'What Is High Blood Pressure?',
				body: 'Blood pressure measures the force of blood against artery walls. Hypertension occurs when that force stays elevated over time. Many people feel no symptoms, which is why regular checks are essential. Silent damage can build for years before a major event.',
			},
			{
				heading: 'Why Early Detection Matters',
				body: 'Catching high blood pressure early allows treatment before arteries stiffen and the heart is strained. Timely care lowers the risk of heart attack, stroke, kidney disease, and vision loss, and makes lifestyle changes more effective.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'High blood pressure is highly manageable with the right plan. If readings are repeatedly elevated, or you have dizziness, chest discomfort, or a family history of heart disease, schedule an evaluation so care can begin before complications develop.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Common Warning Signs to Watch',
				lead: 'Many people have no symptoms, but some notice:',
				items: [
					'Frequent headaches',
					'Shortness of breath',
					'Nosebleeds',
					'Chest discomfort or palpitations',
					'Vision changes',
					'Persistent fatigue or confusion',
				],
				closing:
					'These signs are not specific to hypertension alone. Seek medical advice if they appear or worsen.',
				image: {
					src: '/assets/expertise-hypertension.webp',
					alt: 'Clinician monitoring blood pressure in a care setting',
					width: 1440,
					height: 1080,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'Risk Factors for Hypertension',
				lead: 'Several factors can increase the risk:',
				items: [
					'Family history of high blood pressure',
					'Excess body weight',
					'High-salt diet',
					'Physical inactivity',
					'Smoking or heavy alcohol use',
					'Chronic stress and poor sleep',
				],
				closing:
					'Knowing your risk helps you and your doctor build a prevention plan that fits your life.',
				image: {
					src: '/assets/article-hypertension-risk.webp',
					alt: 'Clinician measuring a patient’s blood pressure with a cuff and gauge',
					width: 6000,
					height: 4000,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Protecting Heart Health Through Daily Habits',
				lead: 'Many lifestyle steps meaningfully lower blood pressure:',
				items: [
					'Reduce sodium and processed foods',
					'Stay active most days of the week',
					'Maintain a healthy weight',
					'Take prescribed medicines consistently',
					'Limit alcohol and avoid tobacco',
				],
				closing:
					'Small, steady changes, paired with regular monitoring, support long-term heart health.',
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
		meta: 'January 27, 2025',
		image: {
			src: '/assets/contact.webp',
			alt: 'Doctor consulting with a patient using charts in a clinic',
			width: 1440,
			height: 720,
		},
		intro:
			'Chronic conditions such as diabetes, hypertension, and heart disease require ongoing care, not one-time treatment. A structured management plan helps patients stay stable, prevent flare-ups, and improve everyday quality of life.',
		sections: [
			{
				heading: 'What Is Chronic Disease Management?',
				body: 'Chronic disease management is a long-term partnership between patient and clinician. It combines regular monitoring, medication review, lifestyle coaching, and clear goals so conditions stay controlled and complications are caught early.',
			},
			{
				heading: 'Why Ongoing Care Matters',
				body: 'Without follow-up, chronic illnesses can progress quietly. Consistent care reduces hospital visits, keeps symptoms manageable, and helps patients understand when to adjust habits or seek urgent help.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'If you live with a long-term condition, or notice new symptoms, medication side effects, or worsening control, schedule a visit. Early adjustments protect organs and keep your care plan working for you.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Key Parts of a Care Plan',
				lead: 'A strong management plan usually includes:',
				items: [
					'Regular check-ups and lab monitoring',
					'Medication review and adherence support',
					'Personalized nutrition guidance',
					'Activity goals suited to your ability',
					'Clear warning signs to watch for',
					'Coordinated follow-up with specialists when needed',
				],
				closing:
					'Ask your doctor which elements matter most for your specific diagnosis.',
				image: {
					src: '/assets/article-care-plan.webp',
					alt: 'Laptop, stethoscope, and medical notes on a desk',
					width: 5400,
					height: 3600,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'Challenges Patients Often Face',
				lead: 'Common barriers to staying on track include:',
				items: [
					'Missed appointments or delayed labs',
					'Confusion about medications',
					'Difficulty changing daily habits',
					'Cost or access to care',
					'Stress, fatigue, or low motivation',
					'Unclear goals or next steps',
				],
				closing:
					'Naming these challenges makes it easier to solve them with your care team.',
				image: {
					src: '/assets/article-care-challenges.webp',
					alt: 'Surgical team treating a patient in an operating room',
					width: 10800,
					height: 7200,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Staying Well With Long-Term Conditions',
				lead: 'Practical habits that support chronic disease control:',
				items: [
					'Keep a simple symptom and reading log',
					'Take medicines at the same times daily',
					'Prepare questions before each visit',
					'Build movement into your weekly routine',
					'Share lifestyle changes honestly with your doctor',
				],
				closing:
					'Steady routines turn complex care into steps you can maintain day after day.',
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
		meta: 'January 27, 2025',
		image: {
			src: '/assets/service-preventive-care.webp',
			alt: 'Doctor reviewing preventive care data with a patient on a tablet',
			width: 1440,
			height: 720,
		},
		intro:
			'Preventive care helps detect health issues early, often before symptoms appear. For adults, routine screenings, vaccines, and lifestyle counseling are among the most effective ways to protect long-term wellness and reduce future treatment burden.',
		sections: [
			{
				heading: 'What Is Preventive Care?',
				body: 'Preventive care includes checkups, screenings, immunizations, and guidance that reduce the chance of illness or catch disease in an early, treatable stage. It focuses on staying healthy, not only reacting when problems arise.',
			},
			{
				heading: 'Why Prevention Matters',
				body: 'Early detection of high blood pressure, diabetes risk, cholesterol issues, and cancers improves outcomes and often shortens recovery. Prevention also lowers healthcare costs by avoiding advanced disease and emergency care.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'Even if you feel well, schedule recommended adult checkups and age-based screenings. If you have new symptoms, a family history of disease, or long gaps since your last exam, book a visit so your plan stays current.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Core Preventive Visits and Tests',
				lead: 'Adult preventive care often includes:',
				items: [
					'Annual physical exams',
					'Blood pressure and cholesterol checks',
					'Blood sugar and metabolic screening',
					'Cancer screenings based on age and risk',
					'Vaccinations and booster updates',
					'Mental health and lifestyle counseling',
				],
				closing:
					'Your doctor will tailor this list to your age, sex, history, and risk factors.',
				image: {
					src: '/assets/article-preventive-visits.webp',
					alt: 'Clinician in a white coat holding a red stethoscope',
					width: 3500,
					height: 2333,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'Who Benefits Most From Prevention',
				lead: 'Preventive care is especially valuable if you:',
				items: [
					'Are age 40 or older',
					'Have a family history of chronic disease',
					'Live with overweight or obesity',
					'Smoke or formerly smoked',
					'Have limited recent medical follow-up',
					'Want a clear plan for healthy aging',
				],
				closing:
					'Anyone can benefit. Prevention is most powerful when it starts before illness.',
				image: {
					src: '/assets/article-prevention-benefits.webp',
					alt: 'Black and white photo of a stethoscope on a clinic surface',
					width: 3543,
					height: 2362,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Building a Personal Prevention Plan',
				lead: 'Simple steps help make prevention part of everyday life:',
				items: [
					'Schedule checkups before you feel unwell',
					'Keep an updated list of medicines and allergies',
					'Track screenings you are due for',
					'Ask about diet, sleep, and activity goals',
					'Follow through on referrals and lab work',
				],
				closing:
					'Prevention works best as a habit. Small visits and screenings protect years of health.',
			},
		],
	},
	{
		id: 'cholesterol-care',
		slug: 'living-well-with-high-cholesterol-diet-activity-and-medicines',
		titleLead: 'Living Well With High Cholesterol:',
		titleRest: 'Diet, Activity and Medicines',
		title: 'Living Well With High Cholesterol: Diet, Activity and Medicines',
		href: '/blog/living-well-with-high-cholesterol-diet-activity-and-medicines',
		meta: 'February 10, 2025',
		image: {
			src: '/assets/article-hypertension-risk.webp',
			alt: 'Doctor explaining heart health and cholesterol results to a patient',
			width: 1440,
			height: 720,
		},
		intro:
			'High cholesterol rarely causes symptoms, yet over the years it can narrow arteries and raise the risk of heart attack and stroke. The good news is that it responds well to everyday changes and, when needed, to simple medicines.',
		sections: [
			{
				heading: 'What Is High Cholesterol?',
				body: 'Cholesterol is a fatty substance the body needs in small amounts. When levels of LDL, the so-called bad cholesterol, stay high, it can build up in artery walls and slowly restrict blood flow to the heart and brain.',
			},
			{
				heading: 'Why Checking Your Levels Matters',
				body: 'Because there are usually no warning signs, a blood test is the only way to know. Knowing your numbers early gives you time to act before damage develops, and lets your doctor track whether changes are working.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'Ask for a cholesterol check if you are over 40, have diabetes or high blood pressure, or have family members who developed heart disease at a young age. If you already take medicine, keep regular follow-up so doses can be reviewed.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Factors That Raise Cholesterol',
				lead: 'Several things can push cholesterol upward:',
				items: [
					'Diets high in saturated and trans fats',
					'Little regular physical activity',
					'Overweight or carrying extra weight around the waist',
					'Smoking and heavy alcohol use',
					'Family history of high cholesterol',
					'Conditions such as diabetes and an underactive thyroid',
				],
				closing:
					'Some factors can be changed, and others cannot. Focusing on the ones you can change makes a real difference.',
				image: {
					src: '/assets/article-care-challenges.webp',
					alt: 'Doctor discussing lifestyle risk factors with a patient',
					width: 3500,
					height: 2333,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'What Helps Lower Cholesterol',
				lead: 'Many people see improvement with these steps:',
				items: [
					'Choosing more vegetables, fruit, oats, beans, and fish',
					'Cutting back on fried food, processed meats, and sweets',
					'Walking or exercising most days of the week',
					'Reaching and keeping a healthy weight',
					'Stopping smoking',
					'Taking prescribed medicines exactly as advised',
				],
				closing:
					'Small habits repeated every day usually matter more than strict short-term diets.',
				image: {
					src: '/assets/article-care-plan.webp',
					alt: 'Clinician reviewing a care plan with a patient',
					width: 3543,
					height: 2362,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Making a Plan You Can Keep',
				lead: 'A simple routine makes lasting change easier:',
				items: [
					'Agree on a target level with your doctor',
					'Swap one familiar food at a time rather than everything at once',
					'Schedule short walks into your normal day',
					'Repeat the blood test as advised to track progress',
					'Never stop prescribed medicine without talking to your doctor',
				],
				closing:
					'Cholesterol is manageable. With a steady plan and regular checks, most people can lower their risk significantly.',
			},
		],
	},
	{
		id: 'thyroid-health',
		slug: 'thyroid-health-spotting-problems-early',
		titleLead: 'Thyroid Health:',
		titleRest: 'Spotting Problems Early',
		title: 'Thyroid Health: Spotting Problems Early',
		href: '/blog/thyroid-health-spotting-problems-early',
		meta: 'February 24, 2025',
		image: {
			src: '/assets/expertise-heart-thyroid.webp',
			alt: 'Doctor performing a thyroid ultrasound check on a patient in a clinic',
			width: 1600,
			height: 1195,
		},
		intro:
			'The thyroid is a small gland in the neck that helps control energy, weight, temperature, and mood. When it works too slowly or too quickly, the symptoms can look like everyday tiredness or stress, which is why thyroid problems are often missed.',
		sections: [
			{
				heading: 'What Does the Thyroid Do?',
				body: 'The thyroid produces hormones that set the pace of the body’s metabolism. These hormones influence heart rate, digestion, body temperature, and how quickly you use energy.',
			},
			{
				heading: 'Why Early Detection Matters',
				body: 'An underactive or overactive thyroid can usually be treated well once it is found. Left untreated, it can affect the heart, cholesterol levels, bone health, fertility, and quality of life.',
			},
			{
				heading: 'When to See a Doctor',
				body: 'See a doctor if you have several of the symptoms listed here for more than a few weeks, notice a swelling in your neck, or have a family history of thyroid disease. A simple blood test can show whether your thyroid is the cause.',
			},
		],
		splitSections: [
			{
				afterSectionIndex: 0,
				imageSide: 'right',
				heading: 'Common Signs of Thyroid Problems',
				lead: 'Symptoms depend on whether the thyroid is underactive or overactive:',
				items: [
					'Constant tiredness or low energy',
					'Unexplained weight gain or weight loss',
					'Feeling unusually cold or unusually hot',
					'Dry skin and thinning hair, or sweating and a racing heart',
					'Low mood, anxiety, or trouble concentrating',
					'Swelling or fullness at the front of the neck',
				],
				closing:
					'These signs overlap with many other conditions, so testing is the only reliable way to tell.',
				image: {
					src: '/assets/article-diabetes-risk.webp',
					alt: 'Doctor examining a patient during a thyroid check',
					width: 3500,
					height: 2333,
				},
			},
			{
				afterSectionIndex: 1,
				imageSide: 'left',
				heading: 'Who Is More Likely to Be Affected',
				lead: 'Thyroid conditions are more common if you:',
				items: [
					'Are a woman, especially after pregnancy or around menopause',
					'Have a close relative with thyroid disease',
					'Have another autoimmune condition',
					'Are over 60 years old',
					'Have had thyroid surgery or neck radiation',
					'Take certain medicines that affect the thyroid',
				],
				closing:
					'Anyone can develop a thyroid problem, so persistent symptoms deserve a check whatever your age.',
				image: {
					src: '/assets/article-diabetes-risk1.webp',
					alt: 'Clinician taking a patient’s measurements during a check-up',
					width: 3543,
					height: 2362,
				},
			},
		],
		listSections: [
			{
				afterSectionIndex: 1,
				heading: 'Living Well With a Thyroid Condition',
				lead: 'Once diagnosed, these steps help keep treatment on track:',
				items: [
					'Take thyroid medicine at the same time every day',
					'Keep follow-up blood tests so the dose can be adjusted',
					'Tell your doctor about new medicines and supplements',
					'Report new symptoms rather than waiting for the next visit',
					'Keep up with balanced meals, sleep, and gentle activity',
				],
				closing:
					'With the right dose and regular checks, most people with thyroid conditions feel well and live normally.',
			},
		],
	},
] as const;

export const BLOG_LAYOUT = {
	heroSectionId: 'blog-hero',
	heroHeadingId: 'blog-page-heading',
	gridSectionId: 'blog-grid',
	detailSectionId: 'blog-detail',
	/** Figma blog card photo: 326 x 307 frame (width / height). */
	cardImageAspect: '326 / 307',
} as const;

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
	return BLOG_POSTS.find((post) => post.slug === slug);
}
