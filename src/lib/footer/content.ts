/** Figma site footer - connect strip + link columns. */

export const FOOTER_CONNECT = {
	line1: "Let's Connect",
	line2: 'With Me',
} as const;

export const FOOTER_EMAIL = {
	label: 'Email',
	name: 'email',
	placeholder: 'Enter Your Email',
} as const;

export const FOOTER_PROFILE = {
	name: 'Dr. Kamrul',
	role: 'Medicine Specialist',
	image: {
		src: '/assets/dr.png',
		alt: 'Portrait of Dr. Kamrul',
		width: 96,
		height: 96,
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
			{ label: 'Home', href: '/' },
			{ label: 'About', href: '/about' },
			{ label: 'Service', href: '/services' },
			{ label: 'Contact Me', href: '/contact' },
			{ label: 'Book Appointment', href: '/book-appointment' },
			{ label: 'Testimonials', href: '/#reviews' },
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

export const FOOTER_COPYRIGHT_SUFFIX = 'Dr. Kamrul. All Rights Reserved.';

export const FOOTER_LAYOUT = {
	sectionId: 'site-footer',
	headingId: 'footer-connect-heading',
} as const;
