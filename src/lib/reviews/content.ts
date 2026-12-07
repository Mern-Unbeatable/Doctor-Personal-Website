/** Figma “My Patient Review” carousel. The reviews themselves come from the backend (see ./backend.ts). */

export const REVIEWS_HEADING = {
	line1: 'My Patient',
	line2: 'Review',
} as const;

export type PatientReview = {
	id: string;
	quote: string;
	name: string;
	role: string;
	rating: string;
};

export const REVIEWS_LAYOUT = {
	sectionId: 'reviews',
	headingId: 'reviews-heading',
} as const;
