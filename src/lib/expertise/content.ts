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
	splits: readonly ExpertiseSplit[] = [],
	note?: ExpertiseNote,
): ExpertiseCard => ({
	id,
	slug,
	title,
	href: `${EXPERTISE_PAGE_PATH}/${slug}`,
	intro,
	sections,
	splits,
	note,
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
		...(() => {
			const block = care(
				[
					'Blood pressure monitoring',
					'Medical history review',
					'Lifestyle and risk assessment',
					'Laboratory tests when necessary',
				],
				photo(
					'/assets/services1.jpg',
					'Doctor reviewing a patient’s chart during a consultation',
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
					'/assets/contact.jpg',
					'Doctor consulting with a patient across a clinic desk',
					1440,
					960,
				),
				'If you have consistently elevated blood pressure readings or a family history of hypertension, consulting an internal medicine specialist is recommended.',
			);
			return [block.splits, block.note] as const;
		})(),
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
