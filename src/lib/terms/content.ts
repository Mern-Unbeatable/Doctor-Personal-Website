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
				body: 'Welcome to the official website of Dr. Kamrul. By accessing or using this website, you agree to the following Terms & Conditions. Please read them carefully.',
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
				body: 'If you do not agree with any part of these Terms & Conditions, please discontinue use of the website. Thank you for trusting Dr. Kamrul with your care.',
			},
		],
	},
] as const;

export const TERMS_LAYOUT = {
	sectionId: 'terms',
	headingId: 'terms-heading',
} as const;
