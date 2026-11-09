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
		],
		includes: [
			'Comprehensive health assessments',
			'Diagnosis and treatment of acute and chronic conditions',
			'Management of common illnesses (fever, infections, fatigue, pain)',
			'Long-term care for chronic diseases',
			'Preventive health guidance and screenings',
		],
		audience: {
			items: [
				'Adults seeking a primary care physician',
				'Patients with ongoing or unexplained health issues',
				'Individuals managing chronic conditions',
				'Patients needing routine checkups or medical advice',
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
		whyChoose: {
			heading: 'Why Choose General Medicine Consultation',
			items: [
				'Personalized, one-on-one care',
				'Accurate diagnosis and timely treatment',
				'Focus on prevention and long-term wellness',
				'Coordinated care for multiple health concerns',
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
		],
		includes: [
			'Regular monitoring and follow-up visits',
			'Medication review and adherence support',
			'Personalized nutrition and activity guidance',
			'Early detection of complications',
			'Coordinated care with specialists when needed',
		],
		audience: {
			items: [
				'Adults living with diabetes, hypertension, or heart disease',
				'Patients needing ongoing medication management',
				'People with multiple chronic conditions',
				'Anyone seeking a long-term care partnership',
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
		whyChoose: {
			heading: 'Why Choose Chronic Disease Management',
			items: [
				'Structured long-term monitoring',
				'Clear medication and lifestyle guidance',
				'Early attention to warning signs',
				'Care coordinated around your full health picture',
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
		],
		includes: [
			'Age-appropriate health screenings',
			'Risk assessment and lifestyle counseling',
			'Vaccination and booster guidance',
			'Early detection of common adult conditions',
			'Personalized prevention plans',
		],
		audience: {
			items: [
				'Adults who want to stay ahead of health risks',
				'People with a family history of chronic disease',
				'Patients overdue for routine screenings',
				'Anyone building a proactive wellness plan',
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
		whyChoose: {
			heading: 'Why Choose Preventive Healthcare',
			items: [
				'Screenings tailored to your age and risk',
				'Plain-language guidance you can act on',
				'Focus on preventing future complications',
				'A plan that grows with your health needs',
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
		],
		includes: [
			'Nutrition and meal-pattern guidance',
			'Activity plans suited to your ability',
			'Sleep and stress management support',
			'Weight and metabolic health coaching',
			'Follow-up to track progress and adjust goals',
		],
		audience: {
			items: [
				'Adults seeking sustainable habit change',
				'Patients managing weight or low energy',
				'People balancing work stress and sleep',
				'Anyone wanting medically guided wellness support',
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
		whyChoose: {
			heading: 'Why Choose Lifestyle & Wellness Guidance',
			items: [
				'Goals that fit your real schedule',
				'Medical insight behind every habit tip',
				'Support for nutrition, sleep, and activity',
				'Follow-up that keeps momentum going',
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
		],
		includes: [
			'Diabetes risk screening and diagnosis support',
			'Blood sugar monitoring guidance',
			'Medication and insulin plan review',
			'Nutrition and activity counseling for glucose control',
			'Complication prevention and regular follow-up',
		],
		audience: {
			items: [
				'Adults with elevated blood sugar or prediabetes',
				'Patients newly diagnosed with diabetes',
				'People struggling to meet glucose targets',
				'Anyone needing structured diabetes follow-up',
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
		whyChoose: {
			heading: 'Why Choose Diabetes Screening & Management',
			items: [
				'Clear targets and monitoring guidance',
				'Medication plans reviewed with care',
				'Lifestyle support for lasting control',
				'Focus on preventing long-term complications',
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
		],
		includes: [
			'Full vital signs and physical assessment',
			'Blood pressure and metabolic screening',
			'Lab review and interpretation',
			'Personalized screening schedule',
			'Action plan for follow-up care',
		],
		audience: {
			items: [
				'Adults due for an annual health review',
				'Patients wanting a full vitals and lab check',
				'People with new or changing risk factors',
				'Anyone seeking a clear screening schedule',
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
		whyChoose: {
			heading: 'Why Choose Preventive Health Checkups',
			items: [
				'Complete vitals and risk review',
				'Results explained in plain language',
				'A screening plan tailored to you',
				'Early action before problems grow',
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
