/** Figma “Case Study” - home strip plus the dedicated listing page. */

export const CASE_STUDIES_HEADING = 'Case Study';

export const CASE_STUDIES_PAGE_PATH = '/case-study';

export const CASE_STUDIES_CTA = {
	label: 'More Case Study',
	href: CASE_STUDIES_PAGE_PATH,
} as const;

export const CASE_STUDIES_CARD_CTA = 'Full Case Study';

export const CASE_STUDIES_SHOW_MORE = 'Show More';

export type CaseStudyImage = {
	src: string;
	alt: string;
	width: number;
	height: number;
};

export type CaseStudySection = {
	heading: string;
	body: string;
};

export type CaseStudy = {
	id: string;
	slug: string;
	title: string;
	href: string;
	image: CaseStudyImage;
	sections: readonly CaseStudySection[];
	plan: {
		heading: string;
		items: readonly string[];
		image: CaseStudyImage;
	};
	closing: readonly CaseStudySection[];
};

const photo = (
	src: string,
	alt: string,
	width: number,
	height: number,
): CaseStudyImage => ({ src, alt, width, height });

const study = (
	id: string,
	slug: string,
	title: string,
	image: CaseStudyImage,
	sections: readonly CaseStudySection[],
	plan: CaseStudy['plan'],
	closing: readonly CaseStudySection[],
): CaseStudy => ({
	id,
	slug,
	title,
	href: `${CASE_STUDIES_PAGE_PATH}/${slug}`,
	image,
	sections,
	plan,
	closing,
});

/** Full listing on the dedicated page (Figma 2×2). */
export const CASE_STUDIES_PAGE: readonly CaseStudy[] = [
	study(
		'diabetes-management',
		'comprehensive-diabetes-management',
		'Comprehensive Diabetes Management',
		photo(
			'/assets/case-diabetes-management.jpg',
			'Clinician placing a pulse oximeter on a patient’s finger',
			240,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient came in with rising home glucose readings, fatigue, and uncertainty about which daily habits were driving the numbers. Records showed diabetes that had been treated in pieces: medicines adjusted at one visit, meals discussed at another, and long gaps between checks.',
			},
			{
				heading: 'Challenge',
				body: 'The main challenge was building one plan that covered glucose, meals, activity, and follow-up, instead of changing one part while the others stayed the same.',
			},
		],
		{
			heading: 'Treatment Plan',
			items: [
				'Review of glucose history, medicines, and recent lab results',
				'Targets for daily readings and the next blood test',
				'A meal pattern the patient could keep during a normal week',
				'Activity goals matched to fitness and any foot concerns',
				'A follow-up date to adjust the plan from real home logs',
			],
			image: photo(
				'/assets/diabetes-hypertension-treatment.jpg',
				'Glucose meter, test strips, and supplies used in diabetes care',
				5472,
				3648,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Over the following months, home readings settled into the agreed range and the patient kept the meal pattern through a normal work week. Follow-up labs matched the daily logs, so later changes were based on a full picture.',
			},
			{
				heading: 'Conclusion',
				body: 'Diabetes care holds when glucose, meals, activity, and the next check are planned together. A single plan the patient can repeat is more useful than a series of separate adjustments.',
			},
		],
	),
	study(
		'type2-diabetes',
		'managing-type-2-diabetes-effectively',
		'Managing Type 2 Diabetes Effectively',
		photo(
			'/assets/case-type2-diabetes.jpg',
			'Doctor preparing a finger-prick glucose check for a patient',
			235,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient presented with ongoing fatigue, frequent thirst, and fluctuating blood sugar levels. A review of medical history revealed poor glycemic control and inconsistent lifestyle habits.',
			},
			{
				heading: 'Challenge',
				body: 'The primary challenge was achieving stable blood glucose levels while addressing dietary patterns, physical inactivity, and irregular follow-up care.',
			},
		],
		{
			heading: 'Treatment Plan',
			items: [
				'Detailed medical history assessment',
				'Fasting blood glucose and HbA1c testing',
				'Evaluation of lifestyle and dietary habits',
				'Risk factor analysis for diabetes-related complications',
			],
			image: photo(
				'/assets/article-diabetes-glucose.jpg',
				'Close view of a glucose check used in a diabetes treatment plan',
				1280,
				720,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Within several months, the patient achieved improved blood sugar control and reported increased energy levels, better focus, and overall improvement in daily functioning.',
			},
			{
				heading: 'Conclusion',
				body: 'Effective management of Type 2 Diabetes requires early intervention, personalized care, and consistent monitoring. With the right treatment strategy, patients can maintain healthy blood sugar levels and lead active, fulfilling lives.',
			},
		],
	),
	study(
		'multiple-chronic-conditions',
		'managing-multiple-chronic-conditions',
		'Managing Multiple Chronic Conditions',
		photo(
			'/assets/services2.jpg',
			'Clinician reviewing a care plan on a clipboard',
			3072,
			1728,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient was living with more than one long-term condition, including high blood pressure and diabetes, and was taking several medicines. Visits had focused on whichever problem felt urgent that day, so the full picture was hard to see.',
			},
			{
				heading: 'Challenge',
				body: 'The challenge was keeping blood pressure, glucose, and daily medicines aligned, without a plan so crowded that follow-up and side effects were missed.',
			},
		],
		{
			heading: 'Treatment Plan',
			items: [
				'A single list of conditions, medicines, and recent results',
				'Priority targets for blood pressure and blood sugar',
				'A review of medicines that overlap or cause side effects',
				'Meal and activity steps that support more than one condition',
				'A follow-up schedule so each condition is checked on purpose',
			],
			image: photo(
				'/assets/education-credentials.jpg',
				'Doctor reviewing a long-term care plan with a patient',
				1440,
				1200,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Blood pressure and glucose both moved toward the agreed targets, and the medicine list was shorter and easier to follow. The patient knew which result belonged to which visit, so follow-up stopped jumping between problems.',
			},
			{
				heading: 'Conclusion',
				body: 'Several long-term conditions can share one plan when targets, medicines, and the next visit are written down together. Checking each condition on purpose keeps side effects and missed follow-up from slipping through.',
			},
		],
	),
	study(
		'preventive-long-term-wellness',
		'preventive-care-for-long-term-wellness',
		'Preventive Care for Long-Term Wellness',
		photo(
			'/assets/service-preventive-care.jpg',
			'Doctor holding a stethoscope during preventive care',
			1440,
			720,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient felt well and had not had a full checkup in several years. Family history included heart disease and diabetes, and it was unclear which screenings were due now and which could wait.',
			},
			{
				heading: 'Challenge',
				body: 'The challenge was turning a long list of possible tests into a prevention plan the patient would actually complete, then acting on the results instead of filing them away.',
			},
		],
		{
			heading: 'Treatment Plan',
			items: [
				'A screening list based on age, history, and time since the last exam',
				'Blood pressure, glucose, and cholesterol checks',
				'Review of vaccines and lifestyle risks',
				'Plain explanation of any result that needs a next step',
				'A date for the following checkup so prevention stays on schedule',
			],
			image: photo(
				'/assets/prevention-plan.jpg',
				'Clinician giving a vaccination as part of preventive care',
				1920,
				1280,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'The patient completed the screenings that were due, understood which results needed a next step, and left with a date for the following checkup. Family-history risks were written into the plan so they would not be forgotten.',
			},
			{
				heading: 'Conclusion',
				body: 'Preventive care works when the right tests are chosen, explained, and followed. A dated next visit keeps wellness care from waiting until something feels wrong.',
			},
		],
	),
];

/** Home section shows the first row only. */
export const CASE_STUDIES = CASE_STUDIES_PAGE.slice(0, 2);

export const CASE_STUDIES_LAYOUT = {
	sectionId: 'case-studies',
	headingId: 'case-studies-heading',
	pageSectionId: 'case-study-page',
	pageHeadingId: 'case-study-page-heading',
	detailSectionId: 'case-study-detail',
} as const;

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
	return CASE_STUDIES_PAGE.find((item) => item.slug === slug);
}
