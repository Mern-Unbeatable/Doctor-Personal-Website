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

export const SERVICES_PAGE_LAYOUT = {
	heroSectionId: 'services-hero',
	heroHeadingId: 'services-page-heading',
	gridSectionId: 'services-grid',
	detailSectionId: 'service-detail',
	/** Figma service card photo: 383 x 347 frame (width / height). */
	cardImageAspect: '383 / 347',
} as const;
