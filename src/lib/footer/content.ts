/** Figma site footer - connect strip + link columns. */

export const FOOTER_CONNECT = {
	line1: 'Let’s Connect',
	line2: 'With Me',
} as const;

export const FOOTER_EMAIL = {
	label: 'Email',
	name: 'email',
	placeholder: 'Enter Your Email',
} as const;

export const FOOTER_PROFILE = {
	name: 'Dr. Thomas',
	role: 'Medicine Specialist',
	image: {
		src: '/assets/footerImage.webp',
		alt: 'Portrait of Dr. Thomas in a white coat with a stethoscope',
		width: 66,
		height: 66,
	},
} as const;

export const FOOTER_SOCIALS = [
	{ id: 'x', label: 'X', href: 'https://x.com' },
	{ id: 'facebook', label: 'Facebook', href: 'https://facebook.com' },
	{ id: 'instagram', label: 'Instagram', href: 'https://instagram.com' },
	{ id: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com' },
] as const;

export const FOOTER_COLUMNS = [
	{
		title: 'Explore',
		links: [
			{ label: 'Case Studies', href: '/case-study' },
			{ label: 'Blog & Insights', href: '/blog' },
			{ label: 'Areas of Expertise', href: '/areas-of-expertise' },
			{ label: 'FAQs', href: '/faq' },
		],
	},
	{
		title: 'Quick Links',
		links: [
			{ label: 'Service', href: '/services' },
			{ label: 'Contact Me', href: '/contact' },
			{ label: 'Book Appointment', href: '/book-appointment' },
			{ label: 'Pricing', href: '/#fees' },
		],
	},
	{
		title: 'Legal Links',
		links: [
			{ label: 'Terms & Conditions', href: '/terms' },
			{ label: 'Privacy Policy', href: '/privacy' },
		],
	},
] as const;

export const FOOTER_COPYRIGHT_SUFFIX = 'Dr. Thomas. All Rights Reserved.';

export const FOOTER_LAYOUT = {
	sectionId: 'site-footer',
	headingId: 'footer-connect-heading',
} as const;
