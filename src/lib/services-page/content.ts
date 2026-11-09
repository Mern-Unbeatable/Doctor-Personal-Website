/** Dedicated Services page + service detail pages - Figma. */

export const SERVICES_PAGE_TITLE = 'My Services';

export const SERVICES_PAGE_INTRO =
	'Personalized medical services designed to support your health at every stage of life.';

export const SERVICES_DETAIL_INCLUDES_HEADING = 'What This Service Includes';
export const SERVICES_DETAIL_AUDIENCE_HEADING = 'Who This Service Is For';
export const SERVICES_DETAIL_APPROACH_HEADING = 'Consultation Approach';

export type ServiceImage = {
	src: string;
	alt: string;
	width: number;
	height: number;
};

export type ServicesPageCard = {
	id: string;
	slug: string;
	title: string;
	href: string;
	image: ServiceImage;
	/** Detail page intro paragraphs */
	paragraphs: readonly string[];
	/** “What This Service Includes” bullets */
	includes: readonly string[];
	/** Image left + list (Who This Service Is For) */
	audience: {
		items: readonly string[];
		image: ServiceImage;
	};
	/** Full-width approach copy */
	approach: string;
	/** Second approach paragraph, shown under the first */
	approachMore: string;
	/** List left + image right (Why Choose…) */
	whyChoose: {
		heading: string;
		items: readonly string[];
		image: ServiceImage;
	};
};

export const SERVICES_PAGE_CARDS: readonly ServicesPageCard[] = [
	{
		id: 'general-medicine',
		slug: 'general-medicine-consultation',
		title: 'General Medicine Consultation',
		href: '/services/general-medicine-consultation',
		image: {
			src: '/assets/services1.webp',
			alt: 'Doctor reviewing notes with a patient at a clinic desk',
			width: 3840,
			height: 2160,
		},
		paragraphs: [
			'General Medicine Consultation provides comprehensive medical care focused on the diagnosis, treatment, and prevention of adult health conditions.',
			'Dr. Thomas offers thorough evaluations to understand symptoms, medical history, and overall health, ensuring accurate diagnosis and effective treatment plans.',
			'Whether you are visiting for the first time or returning for follow-up care, each appointment is unhurried and focused on you. Questions are welcome at every step, so you leave knowing what was found and what happens next.',
		],
		includes: [
			'Comprehensive health assessments',
			'Diagnosis and treatment of acute and chronic conditions',
			'Management of common illnesses (fever, infections, fatigue, pain)',
			'Long-term care for chronic diseases',
			'Preventive health guidance and screenings',
			'Review of past medical records, test results, and current medications',
			'Referrals to specialists and trusted diagnostic services when needed',
		],
		audience: {
			items: [
				'Adults seeking a primary care physician',
				'Patients with ongoing or unexplained health issues',
				'Individuals managing chronic conditions',
				'Patients needing routine checkups or medical advice',
				'Families who want one doctor they can return to for all their health concerns',
			],
			image: {
				src: '/assets/services3.webp',
				alt: 'Doctor checking a patient’s finger with a pulse oximeter',
				width: 3840,
				height: 2160,
			},
		},
		approach:
			'Each consultation focuses on clear communication and careful listening. Dr. Thomas takes time to explain diagnoses, treatment options, and next steps, helping patients make informed decisions about their health.',
		approachMore:
			'Where further tests or specialist input are needed, Dr. Thomas arranges them promptly and brings the results together into one clear plan. Follow-up visits are scheduled so that progress is reviewed and care stays on track.',
		whyChoose: {
			heading: 'Why Choose General Medicine Consultation',
			items: [
				'Personalized, one-on-one care',
				'Accurate diagnosis and timely treatment',
				'Focus on prevention and long-term wellness',
				'Coordinated care for multiple health concerns',
				'Clear explanations in plain, easy-to-follow language',
			],
			image: {
				src: '/assets/contact.webp',
				alt: 'Doctor consulting with a patient across a clinic desk',
				width: 1440,
				height: 960,
			},
		},
	},
	{
		id: 'chronic-disease',
		slug: 'chronic-disease-management',
		title: 'Chronic Disease Management',
		href: '/services/chronic-disease-management',
		image: {
			src: '/assets/services2.webp',
			alt: 'Hands holding a clipboard during a chronic care visit',
			width: 3072,
			height: 1728,
		},
		paragraphs: [
			'Chronic Disease Management supports patients living with long-term conditions through structured monitoring, medication review, and lifestyle guidance.',
			'Dr. Thomas works with each patient to keep symptoms controlled, reduce complications, and build a care plan that fits daily life.',
			'Living with a long-term condition is easier with steady, dependable support. Regular reviews help catch changes early, keep treatment effective, and reduce the risk of complications over time.',
		],
		includes: [
			'Regular monitoring and follow-up visits',
			'Medication review and adherence support',
			'Personalized nutrition and activity guidance',
			'Early detection of complications',
			'Coordinated care with specialists when needed',
			'Regular monitoring of blood pressure, blood sugar, and other key measures',
			'Medication review and adjustment to keep treatment safe and effective',
		],
		audience: {
			items: [
				'Adults living with diabetes, hypertension, or heart disease',
				'Patients needing ongoing medication management',
				'People with multiple chronic conditions',
				'Anyone seeking a long-term care partnership',
				'People who want a clear, written plan for managing their condition day to day',
			],
			image: {
				src: '/assets/services4.webp',
				alt: 'Doctor monitoring a patient during chronic care follow-up',
				width: 3840,
				height: 2160,
			},
		},
		approach:
			'Each visit focuses on clear goals and careful listening. Dr. Thomas explains results, adjusts plans when needed, and helps patients stay confident managing day-to-day health.',
		approachMore:
			'Care plans are reviewed at every visit and adjusted as your health, routine, and goals change. Patients are encouraged to track their own readings and bring questions, so that managing the condition becomes a shared effort.',
		whyChoose: {
			heading: 'Why Choose Chronic Disease Management',
			items: [
				'Structured long-term monitoring',
				'Clear medication and lifestyle guidance',
				'Early attention to warning signs',
				'Care coordinated around your full health picture',
				'Regular check-ins that catch problems early',
			],
			image: {
				src: '/assets/education-credentials.webp',
				alt: 'Doctor reviewing a long-term care plan with a patient',
				width: 1440,
				height: 1200,
			},
		},
	},
	{
		id: 'preventive-healthcare',
		slug: 'preventive-healthcare',
		title: 'Preventive Healthcare',
		href: '/services/preventive-healthcare',
		image: {
			src: '/assets/service-preventive-care.webp',
			alt: 'Doctor holding a stethoscope during preventive care',
			width: 1440,
			height: 720,
		},
		paragraphs: [
			'Preventive Healthcare focuses on staying well by identifying risks early and guiding healthier daily habits before serious illness develops.',
			'Dr. Thomas provides screenings, counseling, and clear next steps so patients can protect long-term health with confidence.',
			'Many serious conditions develop quietly. Preventive care looks for early warning signs and risk factors, so they can be addressed long before they affect your daily life.',
		],
		includes: [
			'Age-appropriate health screenings',
			'Risk assessment and lifestyle counseling',
			'Vaccination and booster guidance',
			'Early detection of common adult conditions',
			'Personalized prevention plans',
			'Personal risk assessment based on age, family history, and lifestyle',
			'Vaccination advice and guidance on recommended health screenings',
		],
		audience: {
			items: [
				'Adults who want to stay ahead of health risks',
				'People with a family history of chronic disease',
				'Patients overdue for routine screenings',
				'Anyone building a proactive wellness plan',
				'Anyone with a family history of diabetes, heart disease, or high blood pressure',
			],
			image: {
				src: '/assets/article-preventive-visits.webp',
				alt: 'Clinician prepared for preventive screening and counseling',
				width: 3500,
				height: 2333,
			},
		},
		approach:
			'Prevention visits emphasize listening and clarity. Dr. Thomas reviews your risks, explains screening choices, and outlines practical steps you can take between appointments.',
		approachMore:
			'Prevention starts with understanding your own risks. Dr. Thomas explains what the results mean, which habits make the biggest difference, and when to schedule your next check, so that staying healthy feels manageable and practical.',
		whyChoose: {
			heading: 'Why Choose Preventive Healthcare',
			items: [
				'Screenings tailored to your age and risk',
				'Plain-language guidance you can act on',
				'Focus on preventing future complications',
				'A plan that grows with your health needs',
				'Early detection that protects long-term health',
			],
			image: {
				src: '/assets/article-prevention-benefits.webp',
				alt: 'Stethoscope representing preventive medical care',
				width: 3543,
				height: 2362,
			},
		},
	},
	{
		id: 'lifestyle-wellness',
		slug: 'lifestyle-wellness-guidance',
		title: 'Lifestyle & Wellness Guidance',
		href: '/services/lifestyle-wellness-guidance',
		image: {
			src: '/assets/services5.webp',
			alt: 'Doctor discussing a lifestyle and wellness plan with a patient',
			width: 3840,
			height: 2160,
		},
		paragraphs: [
			'Lifestyle & Wellness Guidance helps patients improve energy, sleep, nutrition, and activity with practical steps that fit real routines.',
			'Dr. Thomas translates medical goals into clear habits that support weight, stress, and overall well-being over time.',
			'Small, consistent changes often make the biggest difference to long-term health. Guidance is practical and personal, built around your routine, your preferences, and what you can realistically maintain.',
		],
		includes: [
			'Nutrition and meal-pattern guidance',
			'Activity plans suited to your ability',
			'Sleep and stress management support',
			'Weight and metabolic health coaching',
			'Follow-up to track progress and adjust goals',
			'Guidance on balanced eating and healthy weight management',
			'Advice on sleep, stress, and building sustainable daily habits',
		],
		audience: {
			items: [
				'Adults seeking sustainable habit change',
				'Patients managing weight or low energy',
				'People balancing work stress and sleep',
				'Anyone wanting medically guided wellness support',
				'Patients who want realistic, step-by-step advice instead of strict rules',
			],
			image: {
				src: '/assets/about-expertise.webp',
				alt: 'Doctor discussing wellness and lifestyle goals',
				width: 1440,
				height: 1200,
			},
		},
		approach:
			'Guidance sessions stay practical and personal. Dr. Thomas listens to your routine, sets realistic goals, and adjusts the plan as your progress and needs change.',
		approachMore:
			'Goals are set together and kept small enough to achieve. Progress is reviewed at follow-up visits, and the plan is adjusted so that healthy habits continue to fit into a busy life.',
		whyChoose: {
			heading: 'Why Choose Lifestyle & Wellness Guidance',
			items: [
				'Goals that fit your real schedule',
				'Medical insight behind every habit tip',
				'Support for nutrition, sleep, and activity',
				'Follow-up that keeps momentum going',
				'Advice tailored to your daily routine and goals',
			],
			image: {
				src: '/assets/services1.webp',
				alt: 'Doctor and patient reviewing wellness recommendations',
				width: 3840,
				height: 2160,
			},
		},
	},
	{
		id: 'diabetes-screening',
		slug: 'diabetes-screening-management',
		title: 'Diabetes Screening & Management',
		href: '/services/diabetes-screening-management',
		image: {
			src: '/assets/services6.webp',
			alt: 'Clinician supporting a patient during diabetes care',
			width: 3840,
			height: 2160,
		},
		paragraphs: [
			'Diabetes Screening & Management helps detect blood sugar issues early and keep diabetes controlled through monitoring, medication, and lifestyle care.',
			'Dr. Thomas guides patients through clear targets, follow-up plans, and education that reduce the risk of long-term complications.',
			'Diabetes is far easier to manage when it is found early. Screening is quick and straightforward, and for those already diagnosed, steady monitoring helps keep blood sugar in a healthy range.',
		],
		includes: [
			'Diabetes risk screening and diagnosis support',
			'Blood sugar monitoring guidance',
			'Medication and insulin plan review',
			'Nutrition and activity counseling for glucose control',
			'Complication prevention and regular follow-up',
			'Blood sugar and HbA1c testing, with clear explanation of the results',
			'Guidance on diet, activity, and safe use of diabetes medication',
		],
		audience: {
			items: [
				'Adults with elevated blood sugar or prediabetes',
				'Patients newly diagnosed with diabetes',
				'People struggling to meet glucose targets',
				'Anyone needing structured diabetes follow-up',
				'People with symptoms such as increased thirst, frequent urination, or unexplained tiredness',
			],
			image: {
				src: '/assets/article-diabetes-glucose.webp',
				alt: 'Hands using a glucose meter during diabetes care',
				width: 1280,
				height: 720,
			},
		},
		approach:
			'Diabetes visits prioritize clarity and partnership. Dr. Thomas reviews numbers with you, explains options, and builds a plan you can maintain between appointments.',
		approachMore:
			'Results are explained in simple terms, with a clear target for what to aim for. Regular reviews track your progress, check for early complications, and adjust treatment so that diabetes stays well controlled over the long term.',
		whyChoose: {
			heading: 'Why Choose Diabetes Screening & Management',
			items: [
				'Clear targets and monitoring guidance',
				'Medication plans reviewed with care',
				'Lifestyle support for lasting control',
				'Focus on preventing long-term complications',
				'Support for the whole picture: blood sugar, blood pressure, and heart health',
			],
			image: {
				src: '/assets/article-diabetes-risk.webp',
				alt: 'Blood pressure and diabetes monitoring tools on a desk',
				width: 1280,
				height: 720,
			},
		},
	},
	{
		id: 'preventive-checkups',
		slug: 'preventive-health-checkups',
		title: 'Preventive Health Checkups',
		href: '/services/preventive-health-checkups',
		image: {
			src: '/assets/services4.webp',
			alt: 'Doctor checking blood pressure during a health checkup',
			width: 3840,
			height: 2160,
		},
		paragraphs: [
			'Preventive Health Checkups provide a structured review of vital signs, labs, and risk factors so problems are found while they are still manageable.',
			'Dr. Thomas reviews results with you in plain language and outlines a clear plan for next steps, screenings, and healthy habits.',
			'A routine check-up is one of the simplest ways to look after your future health. It gives you a clear picture of where you stand today and a plan for staying well.',
		],
		includes: [
			'Full vital signs and physical assessment',
			'Blood pressure and metabolic screening',
			'Lab review and interpretation',
			'Personalized screening schedule',
			'Action plan for follow-up care',
			'Blood pressure, heart rate, weight, and body mass index measurements',
			'Review of results with practical advice on any areas to improve',
		],
		audience: {
			items: [
				'Adults due for an annual health review',
				'Patients wanting a full vitals and lab check',
				'People with new or changing risk factors',
				'Anyone seeking a clear screening schedule',
				'Busy professionals who have not had a full health review in a while',
			],
			image: {
				src: '/assets/article-hypertension-risk.webp',
				alt: 'Blood pressure being measured during a checkup',
				width: 6000,
				height: 4000,
			},
		},
		approach:
			'Checkup visits stay thorough and easy to follow. Dr. Thomas explains findings clearly and maps out what to do next for screenings, lifestyle, and follow-up.',
		approachMore:
			'Each check-up ends with a clear summary of your results and a short list of next steps. If anything needs attention, it is explained calmly and followed up, and if everything looks good, you will know when to come back.',
		whyChoose: {
			heading: 'Why Choose Preventive Health Checkups',
			items: [
				'Complete vitals and risk review',
				'Results explained in plain language',
				'A screening plan tailored to you',
				'Early action before problems grow',
				'A complete picture of your health in one visit',
			],
			image: {
				src: '/assets/services2.webp',
				alt: 'Doctor reviewing checkup findings with a patient',
				width: 3072,
				height: 1728,
			},
		},
	},
] as const;

export const SERVICES_PAGE_LAYOUT = {
	heroSectionId: 'services-hero',
	heroHeadingId: 'services-page-heading',
	gridSectionId: 'services-grid',
	detailSectionId: 'service-detail',
	/** Figma service card photo: 383 x 347 frame (width / height). */
	cardImageAspect: '383 / 347',
} as const;

export function getServiceBySlug(slug: string): ServicesPageCard | undefined {
	return SERVICES_PAGE_CARDS.find((card) => card.slug === slug);
}
