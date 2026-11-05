/** Figma “Areas of Expertise” - home strip + dedicated page grid. */

export const EXPERTISE_HEADING = 'Areas of Expertise';

export const EXPERTISE_PAGE_PATH = '/areas-of-expertise';

export const EXPERTISE_CTA = {
	label: 'See More',
	href: EXPERTISE_PAGE_PATH,
} as const;

const card = (
	id: string,
	title: string,
	src: string,
	alt: string,
	width: number,
	height: number,
) =>
	({
		id,
		title,
		href: `${EXPERTISE_PAGE_PATH}#${id}`,
		image: { src, alt, width, height },
	}) as const;

/** Full listing shown on the dedicated page (Figma 2×3). */
export const EXPERTISE_PAGE_CARDS = [
	card(
		'hypertension',
		'Hypertension Management',
		'/assets/expertise-hypertension.jpg',
		'Doctor checking a patient’s blood pressure with a digital monitor',
		500,
		636,
	),
	card(
		'heart-thyroid',
		'Heart & Thyroid Care',
		'/assets/expertise-heart-thyroid.jpg',
		'Doctor performing a thyroid ultrasound examination',
		500,
		636,
	),
	card(
		'respiratory',
		'Respiratory Conditions',
		'/assets/expertise-respiratory.jpg',
		'Doctor listening to a patient’s lungs with a stethoscope',
		500,
		636,
	),
	card(
		'diabetes-hypertension',
		'Diabetes & Hypertension',
		'/assets/services4.jpg',
		'Doctor checking blood pressure during a clinic visit',
		3840,
		2160,
	),
	card(
		'preventive-screenings',
		'Preventive Health Screenings',
		'/assets/service-preventive-care.jpg',
		'Clinician reviewing preventive screening with a patient',
		1200,
		800,
	),
	card(
		'gastrointestinal',
		'Gastrointestinal Health Care',
		'/assets/services2.jpg',
		'Clinician examining a patient during a consultation',
		3072,
		1728,
	),
] as const;

/** Home section shows the first row only. */
export const EXPERTISE_CARDS = EXPERTISE_PAGE_CARDS.slice(0, 3);

export const EXPERTISE_LAYOUT = {
	sectionId: 'expertise',
	headingId: 'expertise-heading',
	pageSectionId: 'expertise-page',
	pageHeadingId: 'expertise-page-heading',
} as const;
