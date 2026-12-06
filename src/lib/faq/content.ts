/** Figma “Any Question?” strip + dedicated FAQ page. The questions themselves come from the backend (see ./backend.ts). */

export const FAQ_HEADING = 'Any Question?';

export const FAQ_PAGE_PATH = '/faq';

export const FAQ_PAGE_TITLE = "Have Questions? We're Here to Help";

export const FAQ_CTA = {
	label: 'See More',
	href: FAQ_PAGE_PATH,
} as const;

export type FaqItem = {
	id: string;
	question: string;
	answer: string;
};

/** Shown instead of the questions when the backend cannot be reached (or has none yet). */
export const FAQ_EMPTY = 'The questions cannot be shown right now. Please try again in a little while.';

export const FAQ_LAYOUT = {
	sectionId: 'faq',
	headingId: 'faq-heading',
	pageSectionId: 'faq-page',
	pageHeadingId: 'faq-page-heading',
} as const;
