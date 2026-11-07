/** Figma “Privacy Policy” page. */

export const PRIVACY_PAGE_PATH = '/privacy';

export const PRIVACY_PAGE_TITLE = 'Privacy Policy';

export const PRIVACY_INTRO =
	'Your privacy is important to us. This Privacy Policy explains how we collect, use, protect, and handle your personal information when you visit or use our website and services.';

export type PrivacyNamedItem = {
	title: string;
	body: string;
};

export type PrivacySection =
	| {
			id: string;
			heading: string;
			kind: 'named-list';
			items: readonly PrivacyNamedItem[];
	  }
	| {
			id: string;
			heading: string;
			kind: 'numbered-list';
			items: readonly string[];
	  }
	| {
			id: string;
			heading: string;
			kind: 'paragraphs';
			bodies: readonly string[];
	  };

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
	{
		id: 'information-we-collect',
		heading: 'Information We Collect',
		kind: 'named-list',
		items: [
			{
				title: 'Personal Information',
				body: 'Name, email address, phone number, and other contact details',
			},
			{
				title: 'Medical-Related Information',
				body: 'Basic health details shared during consultation or appointment requests',
			},
			{
				title: 'Technical Information',
				body: 'IP address, browser type, device information, and usage data',
			},
		],
	},
	{
		id: 'how-we-use',
		heading: 'How We Use Your Information',
		kind: 'numbered-list',
		items: [
			'Scheduling and managing appointments',
			'Responding to inquiries and messages',
			'Improving website functionality and user experience',
			'Maintaining internal records',
			'Complying with legal and regulatory requirements',
		],
	},
	{
		id: 'privacy-rights',
		heading: 'Your Privacy Rights',
		kind: 'numbered-list',
		items: [
			'Request access to your personal data',
			'Request correction of inaccurate information',
			'Request deletion of your data (subject to legal requirements)',
			'Withdraw consent where applicable',
		],
	},
	{
		id: 'data-protection',
		heading: 'Data Protection & Security',
		kind: 'paragraphs',
		bodies: [
			'We implement appropriate technical and organizational measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction.',
			'While we strive to protect your information, no online transmission or storage method is 100% secure.',
		],
	},
	{
		id: 'third-party',
		heading: 'Third-Party Links',
		kind: 'paragraphs',
		bodies: [
			'Our website may contain links to third-party websites. We are not responsible for the privacy practices or content of those external sites.',
		],
	},
	{
		id: 'related',
		heading: 'Related Policies',
		kind: 'paragraphs',
		bodies: [
			'Website use is also governed by our Terms & Conditions. Please review that page for rules on accessing and using this site.',
		],
	},
] as const;

export const PRIVACY_LAYOUT = {
	sectionId: 'privacy',
	headingId: 'privacy-heading',
} as const;
