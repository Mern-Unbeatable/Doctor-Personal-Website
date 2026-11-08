/** Figma “Any Question?” strip + dedicated FAQ page. */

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

/** Home / shared strip shows the first four. */
export const FAQ_ITEMS: readonly FaqItem[] = [
	{
		id: 'book-appointment',
		question: 'How do I book an appointment?',
		answer:
			'You can book an appointment by contacting the clinic directly or by filling out the online booking form.',
	},
	{
		id: 'appointment-required',
		question: 'Do I need an appointment before visiting?',
		answer:
			'Yes, appointments are recommended to ensure proper consultation time and minimal waiting.',
	},
	{
		id: 'chronic-conditions',
		question: 'Does Dr. Kamrul treat chronic conditions?',
		answer:
			'Yes. Care includes diabetes, hypertension, heart and thyroid concerns, and other long-term conditions.',
	},
	{
		id: 'online-consultations',
		question: 'Are online consultations available?',
		answer:
			'Yes. Online consultations are available for suitable visits and follow-ups when an in-person appointment is not required.',
	},
] as const;

/** Full listing on the dedicated FAQ page (Figma). */
export const FAQ_PAGE_ITEMS: readonly FaqItem[] = [
	...FAQ_ITEMS,
	{
		id: 'services',
		question: 'What services does Dr. Kamrul provide?',
		answer:
			'Care includes general medicine consultations, chronic disease management, and preventive health checkups.',
	},
	{
		id: 'new-patients',
		question: 'Is Dr. Kamrul accepting new patients?',
		answer:
			'Yes, new patients are welcome. You can book a first visit through the contact form or by calling the clinic.',
	},
	{
		id: 'first-visit',
		question: 'What should I bring to my first appointment?',
		answer:
			'Please bring a valid ID, any previous medical records, and a list of your current medications.',
	},
	{
		id: 'consultation-length',
		question: 'How long does a consultation usually take?',
		answer:
			'Most consultations take about 20 to 30 minutes, depending on your health needs.',
	},
	{
		id: 'urgent-care',
		question: 'What if I need urgent medical care?',
		answer:
			'For emergencies, contact local emergency services or go to the nearest emergency department right away.',
	},
	{
		id: 'follow-up',
		question: 'Do you offer follow-up consultations?',
		answer:
			'Yes, follow-up consultations are available to review your progress and adjust your care plan.',
	},
] as const;

/** Figma shows this question expanded when the home strip first loads. */
export const FAQ_DEFAULT_OPEN_ID = 'appointment-required';

export const FAQ_LAYOUT = {
	sectionId: 'faq',
	headingId: 'faq-heading',
	pageSectionId: 'faq-page',
	pageHeadingId: 'faq-page-heading',
} as const;
