/** Figma “Case Study” - home strip plus the dedicated listing page. */

export const CASE_STUDIES_HEADING = 'Case Study';

export const CASE_STUDIES_PAGE_PATH = '/case-study';

export const CASE_STUDIES_CTA = {
	label: 'More Case Study',
	href: CASE_STUDIES_PAGE_PATH,
} as const;

export const CASE_STUDIES_CARD_CTA = 'Full Case Study';

export const CASE_STUDIES_SHOW_MORE = 'Show More';

/** How many studies the listing shows before "Show More" reveals the rest. */
export const CASE_STUDIES_INITIAL_COUNT = 4;

export type CaseStudyImage = {
	src: string;
	alt: string;
	width: number;
	height: number;
};

export type CaseStudySection = {
	heading: string;
	body: string;
	more: string;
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
		lead: string;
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
			'/assets/case-diabetes-management.webp',
			'Clinician placing a pulse oximeter on a patient’s finger',
			240,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient came in with rising home glucose readings, fatigue, and uncertainty about which daily habits were driving the numbers. Records showed diabetes that had been treated in pieces: medicines adjusted at one visit, meals discussed at another, and long gaps between checks.',
				more: 'The latest HbA1c had climbed, and eye, kidney, and foot checks were overdue. The patient knew the sugar was high, but not which home reading should prompt a call, or how meals and walking were supposed to fit with the current medicine.',
			},
			{
				heading: 'Challenge',
				body: 'The main challenge was building one plan that covered glucose, meals, activity, and follow-up, instead of changing one part while the others stayed the same.',
				more: 'A dose change without a meal pattern, or a diet note without a date to recheck the labs, left the patient guessing. Comprehensive diabetes care needed those pieces on one program, with complication checks included rather than saved for a later problem.',
			},
		],
		{
			heading: 'Diabetes Management Plan',
			lead: 'The visit turned separate diabetes advice into one program: what to measure, what to change this month, and which body checks belong with the glucose review.',
			items: [
				'Review of glucose history, medicines, and recent lab results',
				'Targets for daily readings and the next blood test',
				'A meal pattern the patient could keep during a normal week',
				'Activity goals matched to fitness and any foot concerns',
				'Eye, kidney, and foot checks booked with the same diabetes plan',
				'A short guide for reading the home log before the next visit',
				'A follow-up date to adjust the plan from real home logs',
			],
			image: photo(
				'/assets/treatment-plan.webp',
				'Doctor reviewing papers with a patient during a treatment plan visit',
				6000,
				3910,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Over the following months, home readings settled into the agreed range and the patient kept the meal pattern through a normal work week. Follow-up labs matched the daily logs, so later changes were based on a full picture.',
				more: 'The patient could name the glucose target, the next lab, and the eye, kidney, and foot checks still on the schedule. Later visits opened that same diabetes program instead of starting again from the newest symptom.',
			},
			{
				heading: 'Conclusion',
				body: 'Diabetes care holds when glucose, meals, activity, and the next check are planned together. A single plan the patient can repeat is more useful than a series of separate adjustments.',
				more: 'Comprehensive management means the medicine, the week of meals, the walking goal, and the organ checks stay on one page. When the next step is chosen before the patient leaves, the gap between visits stops undoing the work.',
			},
		],
	),
	study(
		'type2-diabetes',
		'managing-type-2-diabetes-effectively',
		'Managing Type 2 Diabetes Effectively',
		photo(
			'/assets/case-type2-diabetes.webp',
			'Doctor preparing a finger-prick glucose check for a patient',
			235,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient presented with ongoing fatigue, frequent thirst, and fluctuating blood sugar levels. A review of medical history revealed poor glycemic control and inconsistent lifestyle habits.',
				more: 'Type 2 diabetes was already on the record. The missing piece was a clear link between those symptoms, the swings on the home meter, and days built around large meals, long sitting, and visits spaced too far apart to catch the pattern.',
			},
			{
				heading: 'Challenge',
				body: 'The primary challenge was achieving stable blood glucose levels while addressing dietary patterns, physical inactivity, and irregular follow-up care.',
				more: 'Changing the medicine alone could not hold the glucose while meals, inactivity, and missed checks pulled in different directions. The daily pattern had to be treated with the same care as the prescription.',
			},
		],
		{
			heading: 'Type 2 Treatment Plan',
			lead: 'Care began by confirming how this type 2 diabetes was behaving, then set a routine the patient could keep on ordinary days and bring back to the next visit.',
			items: [
				'Detailed medical history assessment',
				'Fasting blood glucose and HbA1c testing',
				'Evaluation of lifestyle and dietary habits',
				'Risk factor analysis for diabetes-related complications',
				'A meal and walking routine matched to workdays',
				'A follow-up visit to read the home log and adjust care',
			],
			image: photo(
				'/assets/type-2-treatment-plan.webp',
				'Clinician standing with a patient on a treatment table beside a medical scanner',
				9504,
				6336,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Within several months, the patient achieved improved blood sugar control and reported increased energy levels, better focus, and overall improvement in daily functioning.',
				more: 'Thirst eased and the afternoon slump was less severe once readings stopped swinging as widely. Follow-up used the home log, so the next change was based on the month, not a single clinic number.',
			},
			{
				heading: 'Conclusion',
				body: 'Effective management of Type 2 Diabetes requires early intervention, personalized care, and consistent monitoring. With the right treatment strategy, patients can maintain healthy blood sugar levels and lead active, fulfilling lives.',
				more: 'For this patient, that meant acting on the pattern early, fitting meals and walking to a real week, and checking often enough to keep the gain. Those habits are what hold type 2 diabetes steady after the first improvement.',
			},
		],
	),
	study(
		'multiple-chronic-conditions',
		'managing-multiple-chronic-conditions',
		'Managing Multiple Chronic Conditions',
		photo(
			'/assets/services2.webp',
			'Clinician reviewing a care plan on a clipboard',
			3072,
			1728,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient was living with more than one long-term condition, including high blood pressure and diabetes, and was taking several medicines. Visits had focused on whichever problem felt urgent that day, so the full picture was hard to see.',
				more: 'Cholesterol was also above target, and home blood pressure stayed high on days when the clinic reading looked acceptable. Notes from different visits listed different tablets, so the patient was no longer sure which medicine was for sugar, which was for pressure, and which could be questioned.',
			},
			{
				heading: 'Challenge',
				body: 'The challenge was keeping blood pressure, glucose, and daily medicines aligned, without a plan so crowded that follow-up and side effects were missed.',
				more: 'A higher dose for blood pressure could unsettle glucose, and a change for diabetes could affect how the other medicines felt. Without one list, side effects were blamed on the wrong tablet, and the quiet condition was the one that went unchecked.',
			},
		],
		{
			heading: 'Chronic Care Plan',
			lead: 'Every long-term condition was put on one page, so a change for blood pressure, glucose, or cholesterol was checked against the others before the patient went home.',
			items: [
				'A single list of conditions, medicines, and recent results',
				'Priority targets for blood pressure and blood sugar',
				'Cholesterol and kidney results read beside those targets',
				'A review of medicines that overlap or cause side effects',
				'Meal and activity steps that support more than one condition',
				'A written list of what to take, when, and what to report next time',
				'A follow-up schedule so each condition is checked on purpose',
			],
			image: photo(
				'/assets/chronic-care-plan.webp',
				'Black stethoscope on a light blue background',
				5108,
				3405,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Blood pressure and glucose both moved toward the agreed targets, and the medicine list was shorter and easier to follow. The patient knew which result belonged to which visit, so follow-up stopped jumping between problems.',
				more: 'Home pressure and glucose were written in the same log, and cholesterol was reviewed on the planned date rather than when someone remembered. The patient arrived knowing which tablet had changed and which symptom belonged to it.',
			},
			{
				heading: 'Conclusion',
				body: 'Several long-term conditions can share one plan when targets, medicines, and the next visit are written down together. Checking each condition on purpose keeps side effects and missed follow-up from slipping through.',
				more: 'The useful result is not a longer list of problems. It is one visit that owns how blood pressure, diabetes, and cholesterol affect each other, with a shorter medicine list and a date for every condition.',
			},
		],
	),
	study(
		'preventive-long-term-wellness',
		'preventive-care-for-long-term-wellness',
		'Preventive Care for Long-Term Wellness',
		photo(
			'/assets/service-preventive-care.webp',
			'Doctor holding a stethoscope during preventive care',
			1440,
			720,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient felt well and had not had a full checkup in several years. Family history included heart disease and diabetes, and it was unclear which screenings were due now and which could wait.',
				more: 'Sleep, weight, and that family history had never been written in the same note. The patient wanted a plan for this year, not a general list of tests that might matter someday.',
			},
			{
				heading: 'Challenge',
				body: 'The challenge was turning a long list of possible tests into a prevention plan the patient would actually complete, then acting on the results instead of filing them away.',
				more: 'A long menu of screenings is easy to postpone. The harder work was choosing the checks that matched this age and history, explaining each result in plain language, and leaving with one action rather than a folder of numbers.',
			},
		],
		{
			heading: 'Prevention Plan',
			lead: 'Prevention was narrowed to the checks due now. Each result was then turned into a next step the patient could finish, including vaccines and the habits tied to family history.',
			items: [
				'A screening list based on age, history, and time since the last exam',
				'Blood pressure, glucose, and cholesterol checks',
				'Sleep, weight, and family-history risks written into the same note',
				'Review of vaccines and lifestyle risks',
				'Plain explanation of any result that needs a next step',
				'A short list of what is fine, what to repeat, and what needs another visit',
				'A date for the following checkup so prevention stays on schedule',
			],
			image: photo(
				'/assets/preventive-care-plan.webp',
				'Gloved hands reviewing an ECG printout beside medicine bottles and a stethoscope',
				6240,
				4160,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'The patient completed the screenings that were due, understood which results needed a next step, and left with a date for the following checkup. Family-history risks were written into the plan so they would not be forgotten.',
				more: 'Blood pressure, glucose, and cholesterol were read against that family history, and vaccines that were due were given or booked. The patient knew the next checkup date and which result, if any, needed an earlier visit.',
			},
			{
				heading: 'Conclusion',
				body: 'Preventive care works when the right tests are chosen, explained, and followed. A dated next visit keeps wellness care from waiting until something feels wrong.',
				more: 'Long-term wellness is a schedule, not a single exam. When screenings, vaccines, and everyday risks share one plan, prevention continues after the visit instead of starting again only when symptoms appear.',
			},
		],
	),
	study(
		'blood-pressure-control',
		'controlling-high-blood-pressure-long-term',
		'Controlling High Blood Pressure Long-Term',
		photo(
			'/assets/article-blood-pressure.webp',
			'Doctor checking a patient’s blood pressure during a follow-up visit',
			240,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient came in after several home readings above target and occasional headaches. Blood pressure had been treated with a single medicine for years, but readings were rarely checked at home and follow-up visits had been irregular.',
				more: 'Salt in everyday meals, long working hours, and little regular exercise were all part of the picture. The patient was unsure which readings were worrying, and had stopped the medicine twice after feeling well.',
			},
			{
				heading: 'Challenge',
				body: 'The main challenge was keeping blood pressure steady over time, not only lowering it at one visit. Without a routine, readings drifted back up between appointments.',
				more: 'Treatment needed to fit into a busy week: a simple home-check habit, a medicine schedule the patient would actually follow, and small lifestyle changes that could be kept up rather than dropped after a few weeks.',
			},
		],
		{
			heading: 'Blood Pressure Control Plan',
			lead: 'The plan replaced occasional checks with a routine the patient could keep: measure at home, adjust the medicine from real readings, and change the habits that push the numbers up.',
			items: [
				'Review of past readings, medicines, and kidney and heart risk',
				'A home-monitoring routine with a target range and a simple log',
				'Medicine timing agreed around the patient’s daily schedule',
				'Practical steps to reduce salt without giving up family meals',
				'A walking goal that built up gradually',
				'Clear signs that mean call the clinic, not wait for the next visit',
				'Follow-up visits to adjust treatment from the home log',
			],
			image: photo(
				'/assets/treatment-plan.webp',
				'Doctor reviewing a treatment plan with a patient',
				6000,
				3910,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Over the following months, home readings settled into the target range and stayed there. The patient kept up the home log and no longer stopped the medicine when feeling well.',
				more: 'Follow-up visits became shorter and more useful, because the log showed what was happening between appointments. Treatment changes were small and based on real numbers.',
			},
			{
				heading: 'Conclusion',
				body: 'Long-term blood pressure control comes from a routine, not a single prescription. Home readings, a realistic medicine schedule, and a few lasting habits work together.',
				more: 'When the patient understands why the numbers matter and what to do when they change, treatment holds. The next step is always agreed before the patient leaves the clinic.',
			},
		],
	),
	study(
		'thyroid-energy',
		'restoring-energy-with-thyroid-care',
		'Restoring Energy with Thyroid Care',
		photo(
			'/assets/expertise-heart-thyroid.webp',
			'Doctor examining a patient’s neck during a thyroid check',
			235,
			210,
		),
		[
			{
				heading: 'Patient Background',
				body: 'The patient described months of tiredness, weight gain, and feeling cold, with little improvement from rest. Earlier tests had been normal, so the symptoms had mostly been put down to stress and a busy schedule.',
				more: 'A careful history, an examination, and thyroid blood tests were needed to look at the whole picture, including family history and other medicines the patient was taking.',
			},
			{
				heading: 'Challenge',
				body: 'The challenge was finding the cause of ordinary-looking symptoms and then adjusting treatment carefully, since thyroid medicine needs the right dose and regular checks.',
				more: 'Too little treatment leaves symptoms in place, and too much can cause new problems. The plan had to include a dose that could be adjusted from blood tests and from how the patient actually felt.',
			},
		],
		{
			heading: 'Thyroid Care Plan',
			lead: 'The visit linked symptoms to test results, started treatment at a careful dose, and set clear dates for rechecking so the dose could be fine-tuned.',
			items: [
				'Detailed history of symptoms, sleep, weight, and family background',
				'Examination and thyroid blood tests, with results explained clearly',
				'A starting dose and a simple routine for taking the medicine',
				'Guidance on what to expect in the first weeks of treatment',
				'Blood tests booked to recheck levels and adjust the dose',
				'Advice on food, rest, and gentle activity as energy returned',
				'Follow-up visits to confirm symptoms and levels stayed in balance',
			],
			image: photo(
				'/assets/type-2-treatment-plan.webp',
				'Doctor discussing a treatment plan with a patient',
				6000,
				3910,
			),
		},
		[
			{
				heading: 'Outcome',
				body: 'Within a few months the patient reported steadier energy, better sleep, and a return to normal daily activity. Follow-up blood tests confirmed levels had come into the target range.',
				more: 'Because the dose was adjusted from tests and symptoms together, the patient felt involved in the process. Regular rechecks continued at longer intervals once things were stable.',
			},
			{
				heading: 'Conclusion',
				body: 'Thyroid problems are easy to miss when symptoms look like everyday tiredness. Careful testing and a gradual, well-monitored dose can restore energy.',
				more: 'The patient left each visit knowing the current dose, the next test, and which changes to report. That clarity kept treatment on track between appointments.',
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
	/** Figma home card photo: 325 x 307 frame (width / height). */
	cardImageAspect: '325 / 307',
} as const;

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
	return CASE_STUDIES_PAGE.find((item) => item.slug === slug);
}
