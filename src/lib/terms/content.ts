/** Figma “Terms & Conditions” page. */

export const TERMS_PAGE_PATH = '/terms';

export const TERMS_PAGE_TITLE = 'Terms & Conditions';

export type TermsParagraph = {
	type: 'paragraph';
	body: string;
};

export type TermsList = {
	type: 'list';
	intro?: string;
	items: readonly string[];
};

export type TermsBlock = TermsParagraph | TermsList;

export type TermsSection = {
	id: string;
	heading?: string;
	blocks: readonly TermsBlock[];
};

export const TERMS_SECTIONS: readonly TermsSection[] = [
	{
		id: 'intro',
		blocks: [
			{
				type: 'paragraph',
				body: 'Welcome to the official website of Dr. Thomas. By accessing or using this website, you agree to the following Terms & Conditions. Please read them carefully.',
			},
		],
	},
	{
		id: 'acceptance',
		heading: 'Acceptance of Terms',
		blocks: [
			{
				type: 'paragraph',
				body: 'By using this website, booking an appointment, or submitting any form, you acknowledge that you have read, understood, and agreed to these Terms & Conditions.',
			},
		],
	},
	{
		id: 'use-of-website',
		heading: 'Use of Website',
		blocks: [
			{
				type: 'list',
				intro: 'You agree not to:',
				items: [
					'Misuse or interfere with the website’s functionality',
					'Attempt unauthorized access to systems or data',
					'Submit false, misleading, or harmful information',
				],
			},
		],
	},
	{
		id: 'user-responsibilities',
		heading: 'User Responsibilities',
		blocks: [
			{
				type: 'list',
				intro: 'Users are responsible for:',
				items: [
					'Providing accurate and complete information',
					'Keeping your contact details up to date',
					'Following medical advice provided during consultations',
				],
			},
		],
	},
	{
		id: 'medical-disclaimer',
		heading: 'Medical Disclaimer',
		blocks: [
			{
				type: 'paragraph',
				body: 'Information on this website is for general guidance only and is not a substitute for a consultation. For urgent medical concerns, contact your nearest emergency service.',
			},
		],
	},
	{
		id: 'appointments',
		heading: 'Appointments',
		blocks: [
			{
				type: 'list',
				intro: 'When booking an appointment:',
				items: [
					'Submitting a request does not guarantee a time slot until it is confirmed',
					'Please let us know in advance if you need to reschedule or cancel',
					'Consultation timings and fees may change without prior notice',
				],
			},
		],
	},
	{
		id: 'privacy',
		heading: 'Privacy & Data Protection',
		blocks: [
			{
				type: 'paragraph',
				body: 'Your personal information is handled according to our Privacy Policy. By using this website, you consent to the collection and use of data as described on the Privacy Policy page.',
			},
		],
	},
	{
		id: 'intellectual-property',
		heading: 'Intellectual Property',
		blocks: [
			{
				type: 'paragraph',
				body: 'All text, images, and other content on this website belong to Dr. Thomas or are used with permission. You may not copy or reuse them without written consent.',
			},
		],
	},
	{
		id: 'liability',
		heading: 'Limitation of Liability',
		blocks: [
			{
				type: 'paragraph',
				body: 'We work to keep the website accurate and available, but we do not guarantee that it will always be error-free or uninterrupted. We are not liable for losses arising from use of the website, to the extent permitted by law.',
			},
		],
	},
	{
		id: 'changes',
		heading: 'Changes to Terms',
		blocks: [
			{
				type: 'paragraph',
				body: 'We may update these Terms & Conditions at any time. Continued use of the website after changes means you accept the updated terms.',
			},
		],
	},
	{
		id: 'final-note',
		heading: 'Final Note',
		blocks: [
			{
				type: 'paragraph',
				body: 'If you do not agree with any part of these Terms & Conditions, please discontinue use of the website. Thank you for trusting Dr. Thomas with your care.',
			},
		],
	},
] as const;

/** The "Privacy & Data Protection" sentence: the words around the link to the Privacy Policy page. */
export const TERMS_PRIVACY = {
	before: 'Your personal information is handled according to our',
	link: 'Privacy Policy',
	after: '. By using this website, you consent to the collection and use of data as described on the Privacy Policy page.',
};

export const TERMS_LAYOUT = {
	sectionId: 'terms',
	headingId: 'terms-heading',
} as const;
