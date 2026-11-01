/** Figma “Any Question?” FAQ accordion. */

export const FAQ_HEADING = 'Any Question?';

export const FAQ_CTA = {
	label: 'See More',
	href: '#faq',
} as const;

export type FaqItem = {
	id: string;
	question: string;
	answer: string;
};

export const FAQ_ITEMS: readonly FaqItem[] = [
	{
		id: 'book-appointment',
		question: 'How do I book an appointment?',
		answer:
			'You can book online through the contact form, call the clinic, or request a visit during working hours.',
	},
	{
		id: 'appointment-required',
		question: 'Do I need an appointment before visiting?',
		answer:
			'Yes, appointments are recommended to ensure proper consultation time and minimal waiting.',
	},
	{
		id: 'chronic-conditions',
		question: 'Does Dr. Thomas treat chronic conditions?',
		answer:
			'Yes. Care includes hypertension, diabetes, heart and thyroid concerns, and other long-term conditions.',
	},
	{
		id: 'online-consultations',
		question: 'Are online consultations available?',
		answer:
			'Online consultations are available for suitable follow-ups and initial guidance when in-person visits are not required.',
	},
] as const;

export const FAQ_LAYOUT = {
	sectionId: 'faq',
	headingId: 'faq-heading',
} as const;
