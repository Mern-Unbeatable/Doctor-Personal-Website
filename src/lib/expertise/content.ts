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

export const EXPERTISE_LAYOUT = {
	sectionId: 'expertise',
	headingId: 'expertise-heading',
	pageSectionId: 'expertise-page',
	pageHeadingId: 'expertise-page-heading',
	detailSectionId: 'expertise-detail',
	/** Figma home card photo: 440 x 455 frame (width / height). */
	cardImageAspect: '440 / 455',
} as const;
