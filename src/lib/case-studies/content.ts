/** Figma “Case Study” - home strip plus the dedicated listing page. */

export const CASE_STUDIES_HEADING = 'Case Study';

export const CASE_STUDIES_PAGE_PATH = '/case-study';

export const CASE_STUDIES_CTA = {
	label: 'More Case Study',
	href: CASE_STUDIES_PAGE_PATH,
} as const;

export const CASE_STUDIES_CARD_CTA = 'Full Case Study';

export const CASE_STUDIES_SHOW_MORE = 'Show More';

export type CaseStudy = {
	id: string;
	title: string;
	href: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
};

const study = (
	id: string,
	title: string,
	src: string,
	alt: string,
	width: number,
	height: number,
): CaseStudy => ({
	id,
	title,
	href: `${CASE_STUDIES_PAGE_PATH}#${id}`,
	image: { src, alt, width, height },
});

/** Full listing on the dedicated page (Figma 2×2). */
export const CASE_STUDIES_PAGE: readonly CaseStudy[] = [
	study(
		'diabetes-management',
		'Comprehensive Diabetes Management',
		'/assets/case-diabetes-management.jpg',
		'Clinician placing a pulse oximeter on a patient’s finger',
		240,
		210,
	),
	study(
		'type2-diabetes',
		'Managing Type 2 Diabetes Effectively',
		'/assets/case-type2-diabetes.jpg',
		'Doctor preparing a finger-prick glucose check for a patient',
		235,
		210,
	),
	study(
		'multiple-chronic-conditions',
		'Managing Multiple Chronic Conditions',
		'/assets/services2.jpg',
		'Clinician reviewing a care plan on a clipboard',
		3072,
		1728,
	),
	study(
		'preventive-long-term-wellness',
		'Preventive Care for Long-Term Wellness',
		'/assets/service-preventive-care.jpg',
		'Doctor holding a stethoscope during preventive care',
		1440,
		720,
	),
];

/** Home section shows the first row only. */
export const CASE_STUDIES = CASE_STUDIES_PAGE.slice(0, 2);

export const CASE_STUDIES_LAYOUT = {
	sectionId: 'case-studies',
	headingId: 'case-studies-heading',
	pageSectionId: 'case-study-page',
	pageHeadingId: 'case-study-page-heading',
} as const;
