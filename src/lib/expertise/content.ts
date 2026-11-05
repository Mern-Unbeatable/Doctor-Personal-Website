/** Figma “Areas of Expertise” - home strip + dedicated page grid. */

export const EXPERTISE_HEADING = 'Areas of Expertise';

export const EXPERTISE_PAGE_PATH = '/areas-of-expertise';

export const EXPERTISE_CTA = {
	label: 'See More',
	href: EXPERTISE_PAGE_PATH,
} as const;

export type ExpertiseDetailSection = {
	heading: string;
	body: string;
};

export type ExpertiseSplit = {
	heading: string;
	items: readonly string[];
	imageSide: 'left' | 'right';
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
};

export type ExpertiseNote = {
	heading: string;
	body: string;
};

export type ExpertiseCard = {
	id: string;
	slug: string;
	title: string;
	href: string;
	intro: string;
	sections: readonly ExpertiseDetailSection[];
	splits: readonly ExpertiseSplit[];
	note?: ExpertiseNote;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
};

const photo = (
	src: string,
	alt: string,
	width: number,
	height: number,
): ExpertiseSplit['image'] => ({ src, alt, width, height });

/** Diagnosis (image left), Treatment (image right), and When to Seek Care. Same on every detail page. */
const care = (
	diagnosisItems: readonly string[],
	diagnosisImage: ExpertiseSplit['image'],
	treatmentItems: readonly string[],
	treatmentImage: ExpertiseSplit['image'],
	noteBody: string,
): Pick<ExpertiseCard, 'splits' | 'note'> => ({
	splits: [
		{
			heading: 'Diagnosis & Evaluation',
			imageSide: 'left',
			items: diagnosisItems,
			image: diagnosisImage,
		},
		{
			heading: 'Treatment Approach',
			imageSide: 'right',
			items: treatmentItems,
			image: treatmentImage,
		},
	],
	note: {
		heading: 'When to Seek Care',
		body: noteBody,
	},
});

const card = (
	id: string,
	slug: string,
	title: string,
	src: string,
	alt: string,
	width: number,
	height: number,
	intro: string,
	sections: readonly ExpertiseDetailSection[],
	details?: Pick<ExpertiseCard, 'splits' | 'note'>,
): ExpertiseCard => ({
	id,
	slug,
	title,
	href: `${EXPERTISE_PAGE_PATH}/${slug}`,
	intro,
	sections,
	splits: details?.splits ?? [],
	note: details?.note,
	image: { src, alt, width, height },
});

/** Full listing shown on the dedicated page (Figma 2×3). */
export const EXPERTISE_PAGE_CARDS: readonly ExpertiseCard[] = [
	card(
		'hypertension',
		'hypertension-management',
		'Hypertension Management',
		'/assets/expertise-hypertension.jpg',
		'Doctor checking a patient’s blood pressure with a digital monitor',
		500,
		636,
		'Hypertension, or high blood pressure, is a common condition that can lead to serious complications if left untreated. Effective management is essential for protecting heart, brain, and kidney health.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'High blood pressure often develops without clear warning signs. When it stays high, it raises the risk of heart disease, stroke, kidney damage, and vision problems. Regular checks and a clear treatment plan help catch changes early and keep those risks lower.',
			},
		],
		care(
			[
				'Blood pressure monitoring',
				'Medical history review',
				'Lifestyle and risk assessment',
				'Laboratory tests when necessary',
			],
			photo(
				'/assets/diagnosis-evaluation.jpg',
				'Doctor checking a patient’s pulse during an evaluation',
				5760,
				3840,
			),
			[
				'Personalized medication plans',
				'Lifestyle and dietary recommendations',
				'Regular monitoring and follow-ups',
				'Patient education for long-term control',
			],
			photo(
				'/assets/treatment-approach.jpg',
				'Surgical team working together under operating room lights',
				5000,
				3607,
			),
			'If you have consistently elevated blood pressure readings or a family history of hypertension, consulting an internal medicine specialist is recommended.',
		),
	),
	card(
		'heart-thyroid',
		'heart-thyroid-care',
		'Heart & Thyroid Care',
		'/assets/expertise-heart-thyroid.jpg',
		'Doctor performing a thyroid ultrasound examination',
		500,
		636,
		'Heart and thyroid conditions can affect energy, weight, and long-term cardiovascular health. Care focuses on accurate testing, clear explanations, and a plan that fits daily life.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Chest discomfort, irregular heartbeat, fatigue, and unexplained weight change can point to heart or thyroid concerns. Left unaddressed, these conditions can raise the risk of heart disease and other complications. Timely evaluation helps guide treatment before problems grow.',
			},
		],
		care(
			[
				'Heart rhythm and blood pressure checks',
				'Thyroid function blood tests',
				'Medical history and symptom review',
				'Imaging or further labs when necessary',
			],
			photo(
				'/assets/services5.jpg',
				'Doctor discussing a heart and thyroid care plan with a patient',
				3840,
				2160,
			),
			[
				'Personalized medication plans',
				'Lifestyle guidance for heart and thyroid health',
				'Regular monitoring and follow-ups',
				'Patient education for long-term control',
			],
			photo(
				'/assets/about-expertise.jpg',
				'Doctor reviewing heart and thyroid results with a patient',
				1440,
				1200,
			),
			'If you notice chest discomfort, a racing heartbeat, unexplained fatigue, or sudden weight change, consulting an internal medicine specialist is recommended.',
		),
	),
	card(
		'respiratory',
		'respiratory-conditions',
		'Respiratory Conditions',
		'/assets/expertise-respiratory.jpg',
		'Doctor listening to a patient’s lungs with a stethoscope',
		500,
		636,
		'Respiratory conditions affect breathing, energy, and day-to-day comfort. Evaluation looks at symptoms, triggers, and lung health so treatment can start with a clear picture.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Ongoing cough, shortness of breath, wheezing, and chest tightness should not be ignored. Untreated lung problems can limit activity and lead to infections or flare-ups. Early care helps protect breathing and reduce repeat illness.',
			},
		],
		care(
			[
				'Breathing and lung examination',
				'Medical history and trigger review',
				'Oxygen and symptom assessment',
				'Imaging or lung tests when necessary',
			],
			photo(
				'/assets/services3.jpg',
				'Doctor checking a patient’s oxygen during a respiratory visit',
				3840,
				2160,
			),
			[
				'Personalized treatment plans',
				'Lifestyle guidance to reduce flare-ups',
				'Regular monitoring and follow-ups',
				'Patient education for long-term control',
			],
			photo(
				'/assets/education-credentials.jpg',
				'Doctor reviewing a respiratory care plan with a patient',
				1440,
				1200,
			),
			'If you have an ongoing cough, shortness of breath, or wheezing that is not improving, consulting an internal medicine specialist is recommended.',
		),
	),
	card(
		'diabetes-hypertension',
		'diabetes-hypertension',
		'Diabetes & Hypertension',
		'/assets/services4.jpg',
		'Doctor checking blood pressure during a clinic visit',
		3840,
		2160,
		'Diabetes and high blood pressure often appear together and raise the risk of heart, kidney, and nerve complications. Combined care keeps both conditions in view instead of treating them in isolation.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Increased thirst, fatigue, frequent urination, and rising blood pressure can signal that glucose and blood pressure need closer follow-up. Together they increase the chance of heart disease, kidney damage, and vision loss. A coordinated plan helps patients stay ahead of those risks.',
			},
		],
		care(
			[
				'Blood sugar and blood pressure monitoring',
				'Medical history review',
				'Lifestyle and risk assessment',
				'Laboratory tests when necessary',
			],
			photo(
				'/assets/services6.jpg',
				'Clinician supporting a patient during diabetes and blood pressure care',
				3840,
				2160,
			),
			[
				'Personalized medication plans',
				'Lifestyle and dietary recommendations',
				'Regular monitoring and follow-ups',
				'Patient education for long-term control',
			],
			photo(
				'/assets/article-diabetes-glucose.jpg',
				'Glucose meter used to check blood sugar during diabetes care',
				1280,
				720,
			),
			'If you have rising blood sugar, consistently high blood pressure, or a family history of either condition, consulting an internal medicine specialist is recommended.',
		),
	),
	card(
		'preventive-screenings',
		'preventive-health-screenings',
		'Preventive Health Screenings',
		'/assets/service-preventive-care.jpg',
		'Clinician reviewing preventive screening with a patient',
		1200,
		800,
		'Preventive screenings look for health problems before symptoms appear. The goal is to catch risk early and give patients a clear plan for what to do next.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Many serious conditions stay quiet until they are advanced. Skipping routine checks can delay diagnosis of high blood pressure, diabetes, and other chronic disease. Screenings matched to age and history help reduce that delay.',
			},
		],
		care(
			[
				'Age-based health screening review',
				'Medical and family history review',
				'Lifestyle and risk assessment',
				'Laboratory tests when necessary',
			],
			photo(
				'/assets/article-preventive-visits.jpg',
				'Clinician prepared for preventive screening and counseling',
				3500,
				2333,
			),
			[
				'Personalized prevention plans',
				'Lifestyle and dietary recommendations',
				'Regular screening follow-ups',
				'Patient education for long-term wellness',
			],
			photo(
				'/assets/article-prevention-benefits.jpg',
				'Stethoscope representing preventive medical care',
				3543,
				2362,
			),
			'If you are overdue for routine screenings or have a family history of chronic disease, consulting an internal medicine specialist is recommended.',
		),
	),
	card(
		'gastrointestinal',
		'gastrointestinal-health-care',
		'Gastrointestinal Health Care',
		'/assets/services2.jpg',
		'Clinician examining a patient during a consultation',
		3072,
		1728,
		'Gastrointestinal care covers digestion, abdominal symptoms, and conditions that affect how the gut works day to day. Visits focus on a clear history, targeted checks, and practical next steps.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Persistent abdominal pain, reflux, bloating, and changes in bowel habits deserve a proper review. Ignored symptoms can hide inflammation, ulcers, or other treatable problems. Early assessment helps protect digestive health and guide the right tests.',
			},
		],
		care(
			[
				'Symptom and dietary history review',
				'Abdominal examination',
				'Lifestyle and risk assessment',
				'Laboratory or imaging tests when necessary',
			],
			photo(
				'/assets/services4.jpg',
				'Doctor monitoring a patient during a digestive health visit',
				3840,
				2160,
			),
			[
				'Personalized treatment plans',
				'Dietary and lifestyle recommendations',
				'Regular monitoring and follow-ups',
				'Patient education for long-term digestive health',
			],
			photo(
				'/assets/services2.jpg',
				'Clinician reviewing gastrointestinal symptoms with a patient',
				3072,
				1728,
			),
			'If you have persistent abdominal pain, reflux, or a change in bowel habits, consulting an internal medicine specialist is recommended.',
		),
	),
];

/** Home section shows the first row only. */
export const EXPERTISE_CARDS = EXPERTISE_PAGE_CARDS.slice(0, 3);

export const EXPERTISE_LAYOUT = {
	sectionId: 'expertise',
	headingId: 'expertise-heading',
	pageSectionId: 'expertise-page',
	pageHeadingId: 'expertise-page-heading',
	detailSectionId: 'expertise-detail',
} as const;

export function getExpertiseBySlug(slug: string): ExpertiseCard | undefined {
	return EXPERTISE_PAGE_CARDS.find((item) => item.slug === slug);
}
