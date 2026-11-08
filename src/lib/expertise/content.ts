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
	lead: string;
	items: readonly string[];
	closing: string;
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

type SplitCopy = {
	heading: string;
	lead: string;
	items: readonly string[];
	closing: string;
	image: ExpertiseSplit['image'];
};

/** Image-left evaluation, image-right treatment, then When to Seek Care. Headings are per category. */
const care = (
	diagnosis: SplitCopy,
	treatment: SplitCopy,
	noteBody: string,
): Pick<ExpertiseCard, 'splits' | 'note'> => ({
	splits: [
		{
			imageSide: 'left',
			...diagnosis,
		},
		{
			imageSide: 'right',
			...treatment,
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

/** Full listing shown on the dedicated page (Figma 2×3). Copy is written per category. */
export const EXPERTISE_PAGE_CARDS: readonly ExpertiseCard[] = [
	card(
		'hypertension',
		'hypertension-management',
		'Hypertension Management',
		'/assets/expertise-hypertension.webp',
		'Doctor checking a patient’s blood pressure with a digital monitor',
		500,
		636,
		'Hypertension, or high blood pressure, means the force of blood against the artery walls stays higher than it should. Many people feel well for years while that pressure quietly strains the heart, brain, kidneys, and eyes. Dr. Kamrul focuses on finding the pattern behind the readings and building a plan you can follow between visits.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'High blood pressure is often silent. Some people notice headaches, dizziness, blurred vision, or shortness of breath only after readings have been high for a long time. Ongoing pressure raises the chance of heart disease, stroke, kidney damage, and vision loss. Extra risk comes from a family history of hypertension, a high-salt diet, excess weight, inactivity, poor sleep, smoking, and other conditions such as diabetes.',
			},
			{
				heading: 'Living With High Blood Pressure',
				body: 'Day-to-day control depends on more than one clinic reading. Home measurements, taken the way your doctor shows you, often give a clearer picture than a single visit. Medicines, meals, activity, and follow-up work together. Stopping treatment because you feel fine can let the pressure rise again without warning. The aim is steady control that protects you over years, not a one-time normal number.',
			},
		],
		care(
			{
				heading: 'Hypertension Evaluation',
				lead: 'An evaluation looks at the readings themselves and at what may be pushing them up:',
				items: [
					'Repeated blood pressure checks, including a home log when that will help',
					'Review of medicines, salt intake, sleep, stress, and family history',
					'Questions about headaches, vision changes, chest discomfort, and swelling',
					'Blood and urine tests when they will show effects on the kidneys or heart',
					'A look at cholesterol, blood sugar, and weight as part of the same picture',
					'A plain explanation of what your numbers mean and how often to recheck them',
				],
				closing:
					'You leave with a clear next step: what to measure at home, which habits to change first, and when to come back.',
				image: photo(
					'/assets/diagnosis-evaluation.webp',
					'Doctor checking a patient’s pulse during an evaluation',
					5760,
					3840,
				),
			},
			{
				heading: 'Hypertension Treatment',
				lead: 'Treatment is matched to your readings, other health conditions, and the routine you can actually keep:',
				items: [
					'Blood pressure medicine chosen for your health profile, when medicine is needed',
					'Lower-salt meals and a more balanced eating pattern',
					'Regular walking or other activity that fits your ability',
					'Guidance on weight, alcohol, smoking, and sleep when they affect readings',
					'Follow-up visits to confirm control and adjust the plan',
					'Teaching you how to measure blood pressure correctly at home',
				],
				closing:
					'The goal is reliable control over time. One good reading does not replace a plan you can stay with.',
				image: photo(
					'/assets/treatment-approach.webp',
					'Surgical team working together under operating room lights',
					5000,
					3607,
				),
			},
			'Book a visit if home readings stay high, if you have a strong family history of hypertension, or if you have not had your pressure checked in a long time. Seek urgent care for chest pain, sudden weakness, trouble speaking, a severe headache, or sudden vision change. Those symptoms need attention the same day, not the next routine appointment.',
		),
	),
	card(
		'heart-thyroid',
		'heart-thyroid-care',
		'Heart & Thyroid Care',
		'/assets/expertise-heart-thyroid.webp',
		'Doctor performing a thyroid ultrasound examination',
		500,
		636,
		'Heart and thyroid problems often show up in the same places: energy, weight, pulse, and how easily you get short of breath. Thyroid hormone can speed the heart or slow it, and heart strain can change how those symptoms feel. Dr. Kamrul reviews both systems together so treatment is aimed at the real cause, not only the most obvious symptom.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'People may notice a racing or irregular heartbeat, chest discomfort, unusual fatigue, swelling, or a change in exercise tolerance. Thyroid clues include unexplained weight gain or loss, feeling too hot or too cold, hair or skin changes, and a neck fullness. Left untreated, an overactive or underactive thyroid can worsen heart rhythm problems, raise cholesterol, and add strain to the heart over time.',
			},
			{
				heading: 'How the Heart and Thyroid Affect Each Other',
				body: 'Too much thyroid hormone can make the heart beat faster and feel irregular. Too little can slow the pulse, raise cholesterol, and leave you tired and cold. Treating palpitations without checking the thyroid, or treating the thyroid without asking about chest symptoms, can miss half of the story. A joint review looks at blood tests, the pulse, and your day-to-day symptoms before a long-term plan is set.',
			},
		],
		care(
			{
				heading: 'Heart & Thyroid Evaluation',
				lead: 'Evaluation separates heart symptoms from thyroid symptoms, then checks where they overlap:',
				items: [
					'Pulse, rhythm, and blood pressure check during the visit',
					'Thyroid blood tests to see if the gland is overactive or underactive',
					'History of weight change, heat or cold intolerance, fatigue, and family thyroid disease',
					'Review of chest pressure, skipped beats, swelling, and breathlessness',
					'Ultrasound or further heart testing when the exam points that way',
					'A clear explanation of which findings belong to the heart, the thyroid, or both',
				],
				closing:
					'The result is a single picture you can understand, with the next test or treatment named before you leave.',
				image: photo(
					'/assets/services5.webp',
					'Doctor discussing a heart and thyroid care plan with a patient',
					3840,
					2160,
				),
			},
			{
				heading: 'Heart & Thyroid Treatment',
				lead: 'Treatment follows the test results and the symptoms that bother you most:',
				items: [
					'Thyroid treatment matched to whether the gland is overactive or underactive',
					'Heart-rate and blood pressure care when rhythm or pressure is affected',
					'Follow-up blood tests so the plan stays in the right range',
					'Activity and nutrition guidance that fits your current energy',
					'Watch for new palpitations, swelling, chest pain, or sudden weight change',
					'Plain teaching about which changes should prompt a call before the next visit',
				],
				closing:
					'Heart and thyroid care is adjusted over time. A dose or habit that fits today may need a review after the next set of labs.',
				image: photo(
					'/assets/about-expertise.webp',
					'Doctor reviewing heart and thyroid results with a patient',
					1440,
					1200,
				),
			},
			'See a doctor for chest discomfort, a heartbeat that feels racing or irregular, unexplained fatigue, or weight that changes without a clear reason. Sudden chest pain, fainting, severe shortness of breath, or one-sided weakness needs urgent care the same day. A planned visit is the right step when symptoms are milder but keep returning.',
		),
	),
	card(
		'respiratory',
		'respiratory-conditions',
		'Respiratory Conditions',
		'/assets/expertise-respiratory.webp',
		'Doctor listening to a patient’s lungs with a stethoscope',
		500,
		636,
		'Respiratory care looks at cough, wheeze, chest tightness, and breathlessness, and at the triggers that set them off. A short infection and a longer lung condition can feel similar at first. Dr. Kamrul starts with a careful history and exam so treatment matches the pattern, whether that is a flare, an infection, or a condition that needs ongoing follow-up.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'A cough that lasts, wheezing, chest tightness, and getting winded on stairs or during usual tasks should not be brushed aside. Nighttime symptoms, repeated chest infections, and needing to stop activity to catch your breath are also important clues. Without a plan, flare-ups can limit work and exercise, and infections can come back more often. Smoking, dust, strong scents, cold air, and recent illness are common triggers worth naming at the visit.',
			},
			{
				heading: 'Day-to-Day Breathing Concerns',
				body: 'Many people adapt by walking slower or avoiding the situations that make them cough, which hides how much the problem has grown. A short note of when symptoms start, what you were doing, and what helped makes the visit more useful. Care also covers how you use inhalers or other breathing medicines if you already have them, because technique changes how well treatment works.',
			},
		],
		care(
			{
				heading: 'Respiratory Evaluation',
				lead: 'Evaluation builds a picture of your breathing, not only a single symptom:',
				items: [
					'Listening to the lungs and checking oxygen during the visit',
					'History of cough, wheeze, infections, smoking, and home or work triggers',
					'Review of inhalers or other breathing medicines and how you use them',
					'Questions about nighttime symptoms, exercise limits, and recent illness',
					'Chest imaging when infection or another lung problem is possible',
					'Breathing tests when they will clarify the pattern and guide treatment',
				],
				closing:
					'You should leave knowing what the exam showed, which tests are still needed, and what to watch until the next visit.',
				image: photo(
					'/assets/respiratory-evaluation.webp',
					'Chest X-ray used during a respiratory evaluation',
					2775,
					3367,
				),
			},
			{
				heading: 'Respiratory Treatment',
				lead: 'Treatment is aimed at the type of breathing problem and at the triggers you can change:',
				items: [
					'A plan matched to infection, flare-ups, or longer-term lung disease',
					'Medicine review, including a check of inhaler technique when relevant',
					'Steps to cut smoke, dust, and other irritants that set off symptoms',
					'A written approach for what to do when breathing suddenly worsens',
					'Follow-up after an infection or when the usual pattern changes',
					'Teaching you which symptoms can be watched and which need a sooner visit',
				],
				closing:
					'Better days come from both the right medicine and a plan you can use when symptoms flare at home.',
				image: photo(
					'/assets/respiratory-treatment.webp',
					'Clinician holding a nebulizer during respiratory treatment',
					5760,
					3840,
				),
			},
			'Arrange a visit for a cough that lingers, wheezing, chest tightness, or breathlessness that limits usual activity. Seek urgent care if you are struggling to speak in full sentences, lips or fingertips look blue, or breathing is getting worse quickly. Those signs should not wait for a routine appointment.',
		),
	),
	card(
		'diabetes-hypertension',
		'diabetes-hypertension',
		'Diabetes & Hypertension',
		'/assets/services4.webp',
		'Doctor checking blood pressure during a clinic visit',
		3840,
		2160,
		'Diabetes and high blood pressure often travel together, and each one makes the other harder on the heart, kidneys, nerves, and eyes. Treating only the sugar, or only the pressure, leaves part of the risk in place. Dr. Kamrul reviews both in the same visit so meals, activity, medicines, and lab follow-up point in one direction.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'High blood sugar may show up as increased thirst, frequent urination, fatigue, blurred vision, slow-healing skin, or numbness in the feet. High blood pressure is often silent until it is already affecting the heart or kidneys. Together they raise the chance of heart disease, kidney disease, vision loss, and nerve problems. Family history, extra weight, a sugary or high-salt diet, and long gaps between checkups add to that risk.',
			},
			{
				heading: 'Why These Conditions Are Managed Together',
				body: 'High glucose can injure blood vessels. High pressure adds strain to the heart and the filters in the kidneys. A shared plan covers what you eat, how you move, which medicines you take, and which labs need repeating. Home logs for glucose and blood pressure help the next visit focus on real patterns instead of a single number from one morning.',
			},
		],
		care(
			{
				heading: 'Diabetes & Hypertension Evaluation',
				lead: 'Evaluation checks sugar and pressure in the same visit, then looks for early effects on the rest of the body:',
				items: [
					'Blood sugar checks and longer-term glucose tests when they are due',
					'Clinic blood pressure readings, plus a home log if you already keep one',
					'Review of thirst, urination, vision, foot sensation, and energy',
					'Kidney, cholesterol, and related blood tests that change the plan',
					'A look at weight, meals, activity, medicines, and family history',
					'Targets for sugar and pressure explained in words you can use at home',
				],
				closing:
					'The visit should end with which numbers to track, which tests are next, and when results will be reviewed.',
				image: photo(
					'/assets/diabetes-hypertension-evaluation.webp',
					'Clinician checking blood pressure during a diabetes and hypertension visit',
					6506,
					4337,
				),
			},
			{
				heading: 'Diabetes & Hypertension Treatment',
				lead: 'Treatment holds both conditions in one plan instead of two separate lists:',
				items: [
					'Medicines for glucose and blood pressure when they are needed',
					'A meal pattern that supports both sugar control and lower salt',
					'An activity plan matched to your fitness and any foot or heart limits',
					'Home glucose and blood pressure checks, with a simple way to record them',
					'Lab follow-up for kidneys, sugar, and other risks on a set schedule',
					'Teaching that connects daily choices with the numbers from your last visit',
				],
				closing:
					'Control improves when the same habits support both conditions. Follow-up is part of treatment, not an extra step after it.',
				image: photo(
					'/assets/diabetes-hypertension-treatment.webp',
					'Glucose meter, test strips, and insulin supplies for diabetes treatment',
					5472,
					3648,
				),
			},
			'Book care if thirst, urination, fatigue, or home glucose readings are rising, or if blood pressure stays high. A family history of diabetes or hypertension is a good reason to be checked even if you feel well. Seek urgent care for chest pain, confusion, vomiting with very high glucose, sudden weakness, or trouble speaking.',
		),
	),
	card(
		'preventive-screenings',
		'preventive-health-screenings',
		'Preventive Health Screenings',
		'/assets/service-preventive-care.webp',
		'Clinician reviewing preventive screening with a patient',
		1200,
		800,
		'Preventive screenings look for problems while they are still easier to treat. Blood pressure, blood sugar, cholesterol, and several cancers can stay quiet until they are advanced. Dr. Kamrul builds the list from your age, sex, family history, and the time since your last checkup, then explains which tests matter now and which can wait.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'The risk of skipping screening is that you feel well while a condition is already underway. High blood pressure, rising blood sugar, high cholesterol, and some cancers often have no early warning. A long gap since the last exam, a family history of heart disease, diabetes, or cancer, smoking, and extra weight all raise the value of a planned checkup. Waiting for pain or a dramatic symptom can turn a simple follow-up into a harder problem.',
			},
			{
				heading: 'What a Screening Visit Covers',
				body: 'A useful visit is more than a stack of lab forms. It includes the story of your health, a focused exam, the tests that fit you, a vaccine review, and time to talk through results in plain language. You should leave knowing what was normal, what needs a second look, and the date of the next check. Prevention works when the plan is specific to you, not a generic list copied for every adult.',
			},
		],
		care(
			{
				heading: 'Screening Evaluation',
				lead: 'The evaluation is built around what is due for you, not every test available:',
				items: [
					'A screening plan based on age, sex, history, and your last results',
					'Blood pressure, weight, and a focused physical exam',
					'Blood tests for sugar, cholesterol, and other risks that fit your history',
					'Discussion of cancer screening that matches current guidance and your risk',
					'A review of vaccines and boosters you may be due for',
					'A written list of what is due now, what can wait, and when to return',
				],
				closing:
					'Abnormal results are explained with a next step. A number on a page is not the end of the visit.',
				image: photo(
					'/assets/screening-evaluation.webp',
					'Clinician checking a patient’s arm during a screening visit',
					1920,
					1282,
				),
			},
			{
				heading: 'Prevention Plan',
				lead: 'After the results, prevention becomes a plan you can act on:',
				items: [
					'Priorities for the next few months, not a long list you cannot start',
					'Meal and activity goals tied to blood pressure, sugar, or weight if those are issues',
					'Follow-up dates for labs, imaging, or the next screening',
					'Help understanding any result that was outside the expected range',
					'Vaccine or lifestyle steps that close a specific gap in your care',
					'Clear advice on symptoms that should not wait for the next checkup',
				],
				closing:
					'The best screening visit changes what you do next. It is not only a record that you were seen.',
				image: photo(
					'/assets/prevention-plan.webp',
					'Clinician giving a vaccination as part of a prevention plan',
					1920,
					1280,
				),
			},
			'Schedule a screening if you are overdue, starting a new stage of adult care, or have a family history of heart disease, diabetes, or cancer. Do not wait for the next annual visit if you develop chest pain, unexplained weight loss, bleeding, a new lump, or symptoms that are getting worse. Those need a sooner appointment.',
		),
	),
	card(
		'gastrointestinal',
		'gastrointestinal-health-care',
		'Gastrointestinal Health Care',
		'/assets/services2.webp',
		'Clinician examining a patient during a consultation',
		3072,
		1728,
		'Gastrointestinal care covers abdominal pain, reflux, bloating, nausea, and changes in bowel habits. Digestion problems can come from food, medicines, infection, or a condition that needs a closer look. Dr. Kamrul starts with a detailed history so the next test is the one that fits, rather than a long list of checks that do not answer the question.',
		[
			{
				heading: 'Symptoms & Risks',
				body: 'Heartburn, upper or lower abdominal pain, bloating, constipation, diarrhea, and nausea are common reasons for a visit. Some patterns need faster attention: blood in the stool, black stools, trouble swallowing, vomiting that does not settle, unintentional weight loss, or pain that wakes you at night. Ignored symptoms can hide inflammation, ulcers, gallbladder trouble, or other treatable problems. A clear timeline of when symptoms started makes that distinction easier.',
			},
			{
				heading: 'How Digestive Symptoms Are Reviewed',
				body: 'The story matters as much as the exam. Meals, coffee, alcohol, pain medicines, antibiotics, and stress can all change reflux, pain, and bowel habits. The visit sorts urgent warning signs from symptoms that can be tracked and treated in clinic. You should understand why a blood test, a change in diet, or a referral for a closer look was chosen.',
			},
		],
		care(
			{
				heading: 'Digestive Evaluation',
				lead: 'Evaluation starts with the pattern of symptoms, then adds only the checks that will change the plan:',
				items: [
					'A detailed history of pain, reflux, nausea, bloating, and bowel habits',
					'Review of meals, medicines, alcohol, and recent infections or antibiotics',
					'An abdominal exam focused on where symptoms are felt',
					'Questions about bleeding, black stools, weight loss, and trouble swallowing',
					'Blood tests for anemia, inflammation, or infection when they will help',
					'Imaging or a referral for endoscopy when symptoms need a closer look',
				],
				closing:
					'You should know which findings are reassuring, which need follow-up, and which symptoms mean you should call sooner.',
				image: photo(
					'/assets/digestive-evaluation.webp',
					'Doctor explaining a medical diagram to a patient during an evaluation',
					6144,
					3456,
				),
			},
			{
				heading: 'Digestive Treatment',
				lead: 'Treatment follows the cause we can identify and the symptoms you live with day to day:',
				items: [
					'Diet changes matched to reflux, bloating, constipation, or diarrhea',
					'Medicines for acid, pain, or bowel pattern when they are appropriate',
					'Guidance on meal timing, fiber, fluids, and foods that trigger symptoms',
					'A review of pain medicines and other drugs that can irritate the stomach',
					'Follow-up if symptoms persist, return, or change after the first plan',
					'Teaching you how to track pain, stools, and meals before the next visit',
				],
				closing:
					'Digestive care works best when the plan is specific. A general instruction to eat better is not a treatment plan.',
				image: photo(
					'/assets/digestive-treatment.webp',
					'Clinician in mask and gloves performing a procedure during treatment',
					4840,
					2723,
				),
			},
			'Make an appointment for reflux, abdominal pain, bloating, or a bowel pattern that is new and not settling. Seek prompt care for vomiting blood, black or bloody stools, severe abdominal pain, trouble swallowing, fainting, or weight loss you cannot explain. Those symptoms should not wait for a routine opening.',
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
	/** Figma home card photo: 440 x 455 frame (width / height). */
	cardImageAspect: '440 / 455',
} as const;

export function getExpertiseBySlug(slug: string): ExpertiseCard | undefined {
	return EXPERTISE_PAGE_CARDS.find((item) => item.slug === slug);
}
