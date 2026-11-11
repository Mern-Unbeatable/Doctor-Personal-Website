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
		id: 'how-we-share',
		heading: 'How We Share Your Information',
		kind: 'numbered-list',
		items: [
			'We do not sell your personal information to anyone',
			'With service providers that help us run the website, such as hosting and email delivery',
			'With other healthcare professionals, when you ask us to or when your care requires it',
			'When required by law, regulation, or a valid legal request',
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
		id: 'data-retention',
		heading: 'Data Retention',
		kind: 'paragraphs',
		bodies: [
			'We keep personal information only for as long as it is needed for the purposes described in this policy, or as required by law and professional standards.',
		],
	},
	{
		id: 'cookies',
		heading: 'Cookies & Usage Data',
		kind: 'paragraphs',
		bodies: [
			'Our website may use cookies and similar technologies to keep pages working properly and to understand how the site is used. You can control cookies through your browser settings.',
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
		id: 'children',
		heading: "Children's Privacy",
		kind: 'paragraphs',
		bodies: [
			'Our website is intended for adults. Appointments for a child should be requested by a parent or legal guardian.',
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

/** The "Related Policies" sentence: the words around the link to the Terms page. */
export const PRIVACY_RELATED = {
	before: 'Website use is also governed by our',
	link: 'Terms & Conditions',
	after: '. Please review that page for rules on accessing and using this site.',
};

export const PRIVACY_LAYOUT = {
	sectionId: 'privacy',
	headingId: 'privacy-heading',
} as const;
