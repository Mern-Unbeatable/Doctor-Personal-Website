/** Figma “My Patient Review” carousel. */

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

export const PATIENT_REVIEWS: readonly PatientReview[] = [
	{
		id: 'michael-r',
		quote:
			'Dr. Kamrul took the time to listen and explain my condition clearly. I felt confident and well cared for throughout my treatment.',
		name: 'Michael R.',
		role: 'Patient',
		rating: '4.9',
	},
	{
		id: 'william-k',
		quote:
			'Professional, calm, and thorough. Every visit feels focused on my long-term health, not just quick fixes.',
		name: 'William K.',
		role: 'Patient',
		rating: '5.0',
	},
	{
		id: 'sarah-l',
		quote:
			'He explained my chronic care plan in simple words and checked in regularly. I finally feel in control of my health.',
		name: 'Sarah L.',
		role: 'Patient',
		rating: '4.8',
	},
	{
		id: 'james-t',
		quote:
			'Clear guidance, respectful care, and no rush. Booking was easy and follow-up support was excellent.',
		name: 'James T.',
		role: 'Patient',
		rating: '4.9',
	},
	{
		id: 'emily-s',
		quote:
			'My blood pressure is finally stable. Dr. Kamrul adjusted my plan carefully and never made me feel rushed.',
		name: 'Emily S.',
		role: 'Patient',
		rating: '5.0',
	},
	{
		id: 'david-m',
		quote:
			'Honest answers, practical advice, and real follow-through. I trust him with my family’s care.',
		name: 'David M.',
		role: 'Patient',
		rating: '4.9',
	},
	{
		id: 'priya-n',
		quote:
			'He caught issues early during my checkup and explained every next step. I left feeling informed and calm.',
		name: 'Priya N.',
		role: 'Patient',
		rating: '4.8',
	},
] as const;

export const REVIEWS_LAYOUT = {
	sectionId: 'reviews',
	headingId: 'reviews-heading',
} as const;
